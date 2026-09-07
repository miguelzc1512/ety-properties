// src/pages/Property.jsx
import { useParams, Link } from "react-router-dom";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { db, functions } from "../lib/firebase";
import { httpsCallable } from "firebase/functions";
import { doc, getDoc } from "firebase/firestore";

// 🌐 Idioma
import { useLang } from "../context/LangContext.jsx";

// Componentes
import PropertyMap from "../components/PropertyMap.jsx";
import PropertyDetailsCard from "../components/PropertyDetailsCard.jsx";
import PriceContactCard from "../components/PriceContactCard.jsx";

// Analítica
import { trackPropertyView } from "../lib/analytics.js";

// ✅ Logo para emails / PDF
import brandLogoUrl from "../assets/Logotipo-Horizontal-Azul.png?url";

/* ====================== Helpers i18n robustos ====================== */
function pickTextI18n(v, lang = "es") {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const take = (x) => (typeof x === "string" && x.trim() ? x : null);
    return take(v[lang]) ?? take(v.es) ?? take(v.en) ?? "";
  }
  return String(v ?? "");
}

function extractIdFromSlug(slug = "") {
  const parts = slug.split("-").filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}

function formatPriceMXN(n, lang = "es") {
  if (typeof n !== "number") return lang === "en" ? "Price on request" : "Precio a consultar";
  const locale = lang === "en" ? "en-US" : "es-MX";
  return n.toLocaleString(locale, {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function unitSuffix(priceUnit, lang = "es") {
  const u = String(priceUnit || "").toLowerCase();
  const es = { noche: "/noche", semana: "/semana", mes: "/mes", día: "/día", dia: "/día" };
  const en = { noche: "/night", semana: "/week", mes: "/month", día: "/day", dia: "/day" };
  const dict = lang === "en" ? en : es;
  return dict[u] || "";
}

/* ============ Helper E.164 MX ============ */
function toE164MX(raw) {
  if (!raw) return "";
  const digits = String(raw).replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("52")) return digits;
  if (digits.length === 10) return "52" + digits;
  return digits;
}

/* ============ Helpers de metraje (rango/label) ============ */
const fmtNum = (n, lang = "es") => Number(n).toLocaleString(lang === "en" ? "en-US" : "es-MX");
function makeLabel({ min, max, label, unit = "m²", lang = "es" }) {
  const lbl = (label || "").trim();
  if (lbl) return lbl;
  const hasMin = min != null;
  const hasMax = max != null;
  if (!hasMin && !hasMax) return "";
  if (hasMin && hasMax) return `${fmtNum(min, lang)} a ${fmtNum(max, lang)} ${unit}`;
  if (hasMin) return `${fmtNum(min, lang)} ${unit}`;
  return `${fmtNum(max, lang)} ${unit}`;
}

export default function Property() {
  const { lang } = useLang();
  const { slug } = useParams();
  const docId = useMemo(() => extractIdFromSlug(slug), [slug]);

  const t = (es, en) => (lang === "en" ? en : es);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [p, setP] = useState(null);

  // Carrusel
  const [hovering, setHovering] = useState(false);
  const [idx, setIdx] = useState(0);
  const goPrev = useCallback(
    () => setIdx((i) => (p?.media?.length ? (i - 1 + p.media.length) % p.media.length : 0)),
    [p?.media?.length]
  );
  const goNext = useCallback(
    () => setIdx((i) => (p?.media?.length ? (i + 1) % p.media.length : 0)),
    [p?.media?.length]
  );

  // Video refs/estado
  const videoRefs = useRef([]);
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => {
    videoRefs.current.forEach((v) => { if (v && !v.paused) v.pause(); });
    setIsPlaying(false);
  }, [idx]);

  // Auto avance
  useEffect(() => {
    const total = p?.media?.length ?? 0;
    if (total < 2) return;
    if (hovering) return;
    if (isPlaying) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % total), 3000);
    return () => clearInterval(id);
  }, [hovering, isPlaying, p?.media?.length]);

  // Swipe móvil
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const onTouchStart = (e) => {
    const t0 = e.touches?.[0];
    if (!t0) return;
    touchStartX.current = t0.clientX;
    touchStartY.current = t0.clientY;
  };
  const onTouchEnd = (e) => {
    const dx = (e.changedTouches?.[0]?.clientX ?? 0) - (touchStartX.current ?? 0);
    const dy = (e.changedTouches?.[0]?.clientY ?? 0) - (touchStartY.current ?? 0);
    if (Math.abs(dy) > Math.abs(dx)) return;
    if (Math.abs(dx) < 30) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  // Compartir
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        return;
      }
    } catch {}
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      window.prompt(t("Copia este enlace:", "Copy this link:"), url);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!docId) { setNotFound(true); setLoading(false); return; }
      try {
        const ref = doc(db, "properties", docId);
        const snap = await getDoc(ref);
        if (!snap.exists()) { if (alive) { setNotFound(true); setLoading(false); } return; }

        const data = snap.data() || {};

        const heroFallback =
          "data:image/svg+xml;utf8," +
          encodeURIComponent(
            `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'>
              <rect width='100%' height='100%' fill='#ffffff'/>
              <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#9ca3af' font-family='Arial' font-size='24'>${t(
                "Sin multimedia","No media"
              )}</text>
            </svg>`
          );

        const imgs = Array.isArray(data.images)
          ? data.images
              .map((x) => (typeof x === "string" ? { kind: "image", url: x } : { kind: "image", url: x?.url, poster: x?.poster, ...x }))
              .filter((x) => x?.url)
          : [];

        const vids = Array.isArray(data.videos)
          ? data.videos
              .map((x) => (typeof x === "string" ? { kind: "video", url: x } : { kind: "video", url: x?.url, poster: x?.poster, ...x }))
              .filter((x) => x?.url)
          : [];

        let media = Array.isArray(data.media)
          ? data.media
              .map((m) => {
                if (!m) return null;
                if (m.kind === "video") return { kind: "video", url: m.url, poster: m.poster };
                return { kind: "image", url: m.url || m };
              })
              .filter((m) => m && m.url)
          : [...imgs, ...vids];

        if (!media.length) media = [{ kind: "image", url: heroFallback }];

        const titleTxt = pickTextI18n(data.title, lang) || pickTextI18n(data.address, lang) || t("Propiedad", "Property");
        const summaryTxt = pickTextI18n(data.description, lang) || data.summary || t("Sin descripción disponible.", "No description available.");
        const addressTxt = pickTextI18n(data.normalizedAddress || data.address, lang) || "";

        // Metrajes con label/rango
        const builtAreaLabel = makeLabel({
          min: data.builtAreaMin,
          max: data.builtAreaMax,
          label: data.builtAreaLabel,
          unit: "m²",
          lang,
        });
        const areaLabel = makeLabel({
          min: data.areaMin,
          max: data.areaMax,
          label: data.areaLabel,
          unit: "m²",
          lang,
        });

        const prop = {
          id: snap.id,
          title: titleTxt,
          price: typeof data.price === "number" ? data.price : null,
          operation: data.operation || data.status || t("Disponible", "Available"),
          priceUnit: data.priceUnit || "",
          estPayment: data.estPayment || null,
          summary: summaryTxt,
          category: data.category || "Otros",
          dynamic: data.dynamic || {},
          builtArea: data.builtArea ?? null,
          builtAreaLabel,
          area: data.area ?? null,
          areaLabel,
          petFriendly: !!data.petFriendly,
          details: {
            bedrooms: data.dynamic?.bedrooms ?? data.bedrooms ?? "—",
            bathrooms: data.dynamic?.bathrooms ?? data.bathrooms ?? "—",
            area: data.area != null ? `${data.area} m²` : data.details?.area || "—",
            lot: data.details?.lot || "—",
            year: data.year || data.details?.year || "—",
            garage:
              (data.dynamic?.parking ?? data.parking) != null
                ? `${data.dynamic?.parking ?? data.parking} ${t("cajones", "spaces")}`
                : data.details?.garage || "—",
          },
          location:
            data.location &&
            ((Number.isFinite(data.location.lat) && Number.isFinite(data.location.lng)) ||
              (Number.isFinite(data.location.latitude) && Number.isFinite(data.location.longitude)) ||
              (Number.isFinite(data.location._lat) && Number.isFinite(data.location._long)))
              ? data.location
              : null,
          address: addressTxt,
          media,
        };

        if (alive) {
          setP(prop);
          setIdx(0);
          setLoading(false);

          try {
            trackPropertyView(db, { id: prop.id, title: prop.title, address: prop.address });
          } catch (e) {
            console.warn("trackPropertyView error", e);
          }
        }
      } catch (e) {
        console.error("Error cargando propiedad:", e);
        if (alive) { setNotFound(true); setLoading(false); }
      }
    })();
    return () => { alive = false; };
  }, [docId, lang]);

  if (loading) {
    return (
      <main className="bg-gray-50 py-8 px-3 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm font-sans">
            {t("Cargando propiedad…", "Loading property…")}
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !p) {
    return (
      <main className="bg-gray-50 py-8 px-3 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="mb-6 flex">
            <ol className="flex items-center space-x-2" role="list">
              <li>
                <Link to="/listings" className="text-sm font-sans font-medium text-gray-500 hover:text-gray-700">
                  {t("Propiedades", "Listings")}
                </Link>
              </li>
            </ol>
          </nav>
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-700 shadow-sm font-sans">
            {t("No encontramos la propiedad solicitada.", "We couldn’t find the requested property.")}
          </div>
        </div>
      </main>
    );
  }

  // Precio mostrado
  const basePrice = formatPriceMXN(p.price, lang);
  const isLodging = String(p.operation).toLowerCase() === "hospedaje";
  const suffix = isLodging ? unitSuffix(p.priceUnit, lang) : "";
  const priceText = `${basePrice}${suffix ? ` ${suffix}` : ""}`;

  // Toggle video
  const togglePlay = (i) => {
    const v = videoRefs.current[i];
    if (!v) return;
    if (v.paused) { v.play(); setIsPlaying(true); } else { v.pause(); setIsPlaying(false); }
  };

  // Lead
  const handleLeadSubmit = async (leadPayload) => {
    const submitLeadFn = httpsCallable(functions, "submitLead");
    try {
      const phone_e164 = toE164MX(leadPayload.phone || "");
      const payload = {
        ...leadPayload,
        phone_e164,
        propertyId: p.id,
        propertyTitle: p.title,
        propertyAddress: p.address || "",
        priceText,
        propertyUrl: window.location.href,
        pageUrl: window.location.href,
        brand: {
          name: "ETY Properties",
          siteUrl: window.location.origin,
          logoUrl: brandLogoUrl,
        },
      };
      await submitLeadFn(payload);
      alert(t("¡Listo! Hemos recibido tu consulta. Un asesor te contactará pronto.", "Got it! We’ve received your inquiry. An agent will contact you soon."));
    } catch (e) {
      console.error("submitLead error", e);
      alert(t("No pudimos enviar tu solicitud. Intenta nuevamente más tarde.", "We couldn’t send your request. Please try again later."));
    }
  };

  return (
    <main className="bg-gray-50 py-8 px-3 sm:px-6 lg:px-8 font-sans">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4 sm:mb-6 flex">
          <ol className="flex items-center space-x-2" role="list">
            <li>
              <Link to="/listings" className="text-sm font-medium text-gray-500 hover:text-gray-700">
                {t("Propiedades", "Listings")}
              </Link>
            </li>
            <li className="hidden sm:flex items-center">
              <svg className="mx-2 h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5.555 17.776l8-16 .894.448-8 16-.894-.448z" />
              </svg>
              <span className="text-sm font-medium text-gray-800">{p.title}</span>
            </li>
          </ol>
        </nav>

        {/* ====== GRID DESKTOP INTACTO; SOLO-MÓVIL AÑADIDO ====== */}
        <div className="grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-3">
          {/* Columna principal */}
          <div className="lg:col-span-2">
            {/* Carrusel (fotos) */}
            <div
              className="relative overflow-hidden rounded-xl shadow-lg"
              onMouseEnter={() => setHovering(true)}
              onMouseLeave={() => setHovering(false)}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              {/* Compartir */}
              <div className="absolute right-2 top-2 sm:right-3 sm:top-3 z-30 flex flex-row-reverse items-center gap-2">
                <button
                  type="button"
                  onClick={copyLink}
                  title={t("Compartir", "Share")}
                  aria-label={t("Compartir enlace", "Share link")}
                  className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 ring-1 ring-black/10 shadow hover:bg-white transition"
                >
                  <span className="material-symbols-outlined text-[20px] sm:text-[22px] text-gray-900">share</span>
                </button>
                <div
                  className={[
                    "pointer-events-none select-none rounded-full bg-gray-900/90 px-2.5 sm:px-3 py-1",
                    "text-[11px] sm:text-xs font-semibold text-white shadow origin-right",
                    "transition-all duration-200",
                    copied ? "opacity-100 translate-x-0 scale-100" : "opacity-0 translate-x-2 scale-95",
                  ].join(" ")}
                >
                  {t("Link copiado", "Link copied")}
                </div>
              </div>

              <div className="relative w-full aspect-[4/3] md:aspect-[3/2]">
                {p.media.map((m, i) => (
                  <div
                    key={i}
                    className={`absolute inset-0 transition-opacity duration-500 ${i === idx ? "opacity-100" : "opacity-0"}`}
                  >
                    {m.kind === "video" ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-white">
                        <video
                          ref={(el) => (videoRefs.current[i] = el)}
                          src={m.url}
                          poster={m.poster || undefined}
                          className="max-h-full max-w-full object-contain"
                          playsInline
                          preload="metadata"
                          controls={false}
                          onClick={() => togglePlay(i)}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          onEnded={() => setIsPlaying(false)}
                        />
                        {(() => {
                          const isPaused = !videoRefs.current[i] || videoRefs.current[i]?.paused;
                          const showBtn = isPaused || hovering;
                          return (
                            <button
                              type="button"
                              aria-label={isPaused ? t("Reproducir video", "Play video") : t("Pausar video", "Pause video")}
                              onClick={() => togglePlay(i)}
                              className={[
                                "absolute z-10 w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-full",
                                "bg-white/90 shadow-lg ring-1 ring-black/10 hover:bg-white",
                                "transition-opacity duration-200",
                                showBtn ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
                              ].join(" ")}
                            >
                              <span className="material-symbols-outlined text-[30px] sm:text-[34px] text-gray-900">
                                {isPaused ? "play_arrow" : "pause"}
                              </span>
                            </button>
                          );
                        })()}
                      </div>
                    ) : (
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundImage: `url("${m.url}")`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Controles del carrusel */}
              {p.media.length > 1 && (
                <>
                  <button
                    onClick={goPrev}
                    aria-label={t("Anterior", "Previous")}
                    className="absolute left-2 sm:left-3 top-1/2 z-20 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-white/90 shadow ring-1 ring-black/5 flex items-center justify-center hover:bg-white"
                  >
                    <span className="material-symbols-outlined text-[20px] sm:text-[22px] md:text-[24px]">chevron_left</span>
                  </button>
                  <button
                    onClick={goNext}
                    aria-label={t("Siguiente", "Next")}
                    className="absolute right-2 sm:right-3 top-1/2 z-20 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-white/90 shadow ring-1 ring-black/5 flex items-center justify-center hover:bg-white"
                  >
                    <span className="material-symbols-outlined text-[20px] sm:text-[22px] md:text-[24px]">chevron_right</span>
                  </button>
                  <div className="pointer-events-none absolute bottom-2 sm:bottom-3 left-0 right-0 flex justify-center gap-1.5">
                    {p.media.map((_, i) => (
                      <span key={i} className={`h-1.5 w-5 sm:w-6 rounded-full ${i === idx ? "bg-white shadow" : "bg-white/60"}`} />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* ===== SOLO MÓVIL: Precio debajo de fotos ===== */}
            <section className="mt-6 lg:mt-0 block lg:hidden rounded-xl bg-white p-4 sm:p-6 shadow-lg">
              <PriceContactCard
                operation={p.operation}
                priceText={priceText}
                propertyTitle={p.title}
                onSubmit={handleLeadSubmit}
              />
            </section>

            {/* Descripción (siempre en columna principal) */}
            <article className="mt-6 lg:mt-8 rounded-xl bg-white p-4 sm:p-6 shadow-lg">
              <h1 className="text-2xl sm:text-3xl font-heading font-bold tracking-tight text-gray-900">{p.title}</h1>
              {p.address && <p className="mt-1 text-sm text-gray-500">{p.address}</p>}
              <p className="mt-3 sm:mt-4 text-base sm:text-lg text-gray-600">{p.summary}</p>
            </article>

            {/* Mapa (siempre en columna principal) */}
            <section className="mt-6 lg:mt-8 rounded-xl bg-white p-4 sm:p-6 shadow-lg">
              <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-gray-900">
                {t("Ubicación", "Location")}
              </h2>
              <div className="mt-4 sm:mt-6">
                <PropertyMap location={p.location} heightClass="h-64 sm:h-80 lg:h-96" />
              </div>
            </section>

            {/* ===== SOLO MÓVIL: Detalles al final ===== */}
            <section className="mt-6 lg:mt-0 block lg:hidden rounded-xl bg-white p-4 sm:p-6 shadow-lg">
              <PropertyDetailsCard
                category={p.category}
                dynamic={p.dynamic}
                baseDetails={{
                  [t("Superficie habitable", "Interior area")]: p.details.area !== "—" ? p.details.area : undefined,
                  [t("Terreno", "Lot")]: p.details.lot !== "—" ? p.details.lot : undefined,
                  [t("Año de construcción", "Year built")]: p.details.year !== "—" ? p.details.year : undefined,
                  [t("Cochera", "Garage")]: p.details.garage !== "—" ? p.details.garage : undefined,
                }}
                propertyId={p.id}
                operation={p.operation}
                petFriendly={p.petFriendly}
                builtArea={p.builtArea}
                builtAreaLabel={p.builtAreaLabel}
                area={p.area}
                areaLabel={p.areaLabel}
              />
            </section>
          </div>

          {/* Barra lateral — ESCRITORIO INTACTO */}
          <aside className="lg:col-span-1">
            <div className="hidden lg:flex lg:sticky lg:top-36 z-30 flex-col gap-6">
              <PriceContactCard
                operation={p.operation}
                priceText={priceText}
                propertyTitle={p.title}
                onSubmit={handleLeadSubmit}
              />
              <PropertyDetailsCard
                category={p.category}
                dynamic={p.dynamic}
                baseDetails={{
                  [t("Superficie habitable", "Interior area")]: p.details.area !== "—" ? p.details.area : undefined,
                  [t("Terreno", "Lot")]: p.details.lot !== "—" ? p.details.lot : undefined,
                  [t("Año de construcción", "Year built")]: p.details.year !== "—" ? p.details.year : undefined,
                  [t("Cochera", "Garage")]: p.details.garage !== "—" ? p.details.garage : undefined,
                }}
                propertyId={p.id}
                operation={p.operation}
                petFriendly={p.petFriendly}
                builtArea={p.builtArea}
                builtAreaLabel={p.builtAreaLabel}
                area={p.area}
                areaLabel={p.areaLabel}
              />
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}