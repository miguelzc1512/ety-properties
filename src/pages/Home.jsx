// src/pages/Home.jsx
import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import TestimonialsCarousel from "../components/TestimonialsCarousel.jsx";
import { useSearch } from "../context/SearchContext.jsx";
import { useLang } from "../context/LangContext.jsx";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, A11y, EffectFade } from "swiper/modules";
import SearchBar from "../components/SearchBar.jsx";
import "swiper/css";
import "swiper/css/effect-fade";

import { db } from "../lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";

const MapPanelGoogle = lazy(() => import("../components/MapPanelGoogle.jsx"));

/* ========================= Textos estáticos ES/EN ========================= */
const T = {
  es: {
    heroTitle: "Encuentra la propiedad de tus sueños",
    heroSubtitle: "La forma más fácil y segura de comprar, rentar o vender.",
    mapTitle: "Explora propiedades en el mapa",
    mapLoading: "Cargando propiedades…",
    mapEmpty: "No encontramos propiedades con ubicación aún.",
    legendSale: "Venta",
    legendRent: "Renta",
    legendStay: "Hospedaje",
    loadingMap: "Cargando mapa…",
    slogan: "“Tu espacio, tu inversión, tu futuro”",
    servicesTitle: "Servicios",
    servicesSubtitle:
      "Un equipo multidisciplinario para acompañarte en cada etapa del proyecto.",
    testimonialsTitle: "Testimonios de Clientes",
    services: [
      { title: "Arquitectos", icon: "architecture", bullets: ["Anteproyecto y ejecutivo","Gestión de licencias y normativa","Optimización de espacios y costos"] },
      { title: "Brokers", icon: "partner_exchange", bullets: ["Estrategia de compra/venta","Análisis comparativo de mercado","Negociación y cierre seguro"] },
      { title: "Interiorismo", icon: "styler", bullets: ["Concepto, materiales y mobiliario","Moodboards y renders","Dirección de detalle y montaje"] },
      { title: "Asesoría legal y notarial", icon: "gavel", bullets: ["Revisión y elaboración de contratos","Regularización de inmuebles","Gestión notarial y escrituración"] },
      { title: "Construcción", icon: "construction", bullets: ["Ejecución de obra y supervisión","Control de calidad y costos","Programa y entrega llave en mano"] },
    ],
  },
  en: {
    heroTitle: "Find the property of your dreams",
    heroSubtitle: "The easiest and safest way to buy, rent, or sell.",
    mapTitle: "Explore properties on the map",
    mapLoading: "Loading properties…",
    mapEmpty: "We couldn’t find properties with location yet.",
    legendSale: "For sale",
    legendRent: "For rent",
    legendStay: "Accommodations",
    loadingMap: "Loading map…",
    slogan: "“Your space, your investment, your future”",
    servicesTitle: "Services",
    servicesSubtitle:
      "A multidisciplinary team to support you at every stage of the project.",
    testimonialsTitle: "Client Testimonials",
    services: [
      { title: "Architecture", icon: "architecture", bullets: ["Concept & construction documents","Permits and code compliance","Space and cost optimization"] },
      { title: "Brokers", icon: "partner_exchange", bullets: ["Buy/sell strategy","Comparative market analysis","Negotiation and secure closing"] },
      { title: "Interior Design", icon: "styler", bullets: ["Concept, materials, and furniture","Moodboards and renderings","Detail supervision and installation"] },
      { title: "Legal & Notary Advisory", icon: "gavel", bullets: ["Contract drafting and review","Property regularization","Notary process & deed management"] },
      { title: "Construction", icon: "construction", bullets: ["Build execution and supervision","Quality and cost control","Schedule and turnkey delivery"] },
    ],
  },
};

/** Tarjeta de servicio para el carrusel (sin cambios) */
function ServiceCard({ title, icon, bullets = [] }) {
  return (
    <article className="snap-start min-w-[280px] md:min-w-[360px] rounded-2xl border border-brand-fog bg-white p-5 shadow-card">
      <div className="mb-3 flex items-center gap-2">
        <span className="material-symbols-outlined text-2xl text-brand-primary">{icon}</span>
        <h3 className="text-lg font-heading font-bold text-[#0f172a]">{title}</h3>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-[#374151]">
        {bullets.map((b, i) => (<li key={i}>{b}</li>))}
      </ul>
    </article>
  );
}

/* Hook simple para detectar móvil (md < 768px) */
function useMediaQuery(query) {
  const get = () => (typeof window !== "undefined" ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    setMatches(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export default function Home() {
  const navigate = useNavigate();
  const { setTipo, setQ } = useSearch();
  const { lang } = useLang();
  const t = T[lang] || T.es;

  const isMobile = useMediaQuery("(max-width: 767.98px)");

  const [docked, setDocked] = useState(false);     // solo afecta a escritorio
  const [dockEl, setDockEl] = useState(null);      // contenedor del portal
  const sentinelRef = useRef(null);

  // Items del mapa
  const [mapItems, setMapItems] = useState([]);
  const [mapLoading, setMapLoading] = useState(true);

  // Hero: imágenes locales
  const heroImgs = Object.values(
    import.meta.glob("../assets/hero/*.{jpg,jpeg,png,webp}", { eager: true, as: "url" })
  );

  // Cargar propiedades para el mapa
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const colRef = collection(db, "properties");
        const qy = query(colRef, orderBy("createdAt", "desc"));
        const snap = await getDocs(qy);
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const withLocation = rows.filter(
          (p) => p?.location && Number.isFinite(p.location.lat) && Number.isFinite(p.location.lng)
        );
        if (alive) setMapItems(withLocation);
      } catch (e) {
        console.error("Error cargando propiedades para el mapa:", e);
        if (alive) setMapItems([]);
      } finally {
        if (alive) setMapLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Encontrar el portal (solo nos interesa en escritorio)
  useEffect(() => {
    if (isMobile) { setDockEl(null); return; }
    const el = document.getElementById("search-dock");
    setDockEl(el || null);
  }, [isMobile]);

  // Observer para activar docked — solo en escritorio
  useEffect(() => {
    if (isMobile) { setDocked(false); return; }
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setDocked(!entry.isIntersecting),
      { threshold: 0, rootMargin: "-70px 0px 0px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isMobile]);

  const goListings = ({ tipo, q }) => {
    setTipo(tipo);
    setQ(q);
    navigate("/listings");
  };

  return (
    <main className="font-body">
      <div ref={sentinelRef} />

      {/* HERO */}
      <section className="relative z-20 px-4 py-16 md:py-20" aria-label="Hero">
        {/* Fondo */}
        <div className="absolute inset-0 -z-10">
          {heroImgs.length > 0 ? (
            <Swiper
              modules={[Autoplay, A11y, EffectFade]}
              effect="fade"
              loop
              autoplay={{ delay: 3500, disableOnInteraction: false }}
              className="h-full w-full"
            >
              {heroImgs.map((url) => (
                <SwiperSlide key={url}>
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="h-full w-full" style={{ background: "#f3ede7" }} />
          )}
          <div className="pointer-events-none absolute inset-0 bg-black/25" />
        </div>

        <div className="mx-auto max-w-5xl">
          <h1 className="mb-4 text-center text-4xl font-heading font-extrabold leading-tight text-white drop-shadow md:text-5xl">
            {t.heroTitle}
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-center text-lg text-white/90 drop-shadow">
            {t.heroSubtitle}
          </p>

          {/* En móvil NO se oculta ni se mueve; en escritorio se acopla al portal */}
          <div
            className={`transition-all duration-300 ${
              !isMobile && docked
                ? "pointer-events-none -translate-y-2 opacity-0"
                : "translate-y-0 opacity-100"
            }`}
          >
            <SearchBar variant="hero" onSubmit={goListings} />
          </div>
        </div>
      </section>

      {/* MAPA */}
      <section className="bg-brand-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-8 text-center text-3xl font-heading font-bold text-brand-primary">
            {t.mapTitle}
          </h2>
        </div>

        <div className="mx-auto max-w-7xl">
          <Suspense
            fallback={
              <div className="h-[500px] grid place-items-center rounded-xl border border-brand-fog shadow-card">
                {t.loadingMap}
              </div>
            }
          >
            <MapPanelGoogle items={mapItems} />
          </Suspense>

          {/* Leyenda */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-sm">
            <div className="inline-flex items-center gap-2">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: "#003C56" }} />
              <span className="font-semibold text-[#0f172a]">{t.legendSale}</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: "#f2e6da" }} />
              <span className="font-semibold text-[#0f172a]">{t.legendRent}</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: "#e6e5e5" }} />
              <span className="font-semibold text-[#0f172a]">{t.legendStay}</span>
            </div>
          </div>

          {/* Estado de carga / vacío */}
          {mapLoading && (
            <div className="mt-3 text-center text-sm text-gray-500">
              {t.mapLoading}
            </div>
          )}
          {!mapLoading && mapItems.length === 0 && (
            <div className="mt-3 text-center text-sm text-gray-500">
              {t.mapEmpty}
            </div>
          )}
        </div>
      </section>

      {/* ESLOGAN */}
      <section className="bg-brand-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-2xl font-heading font-bold leading-tight text-brand-primary md:text-3xl">
            {t.slogan}
          </p>
        </div>
      </section>

      {/* SERVICIOS – Carrusel */}
      <section className="bg-brand-fog px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-6 text-center text-3xl font-heading font-bold text-brand-primary">
            {t.servicesTitle}
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-center text-[#374151]">
            {t.servicesSubtitle}
          </p>

          <Swiper
            key={`services-${lang}`} 
            modules={[Autoplay, A11y]}
            loop
            autoplay={{ delay: 3000, disableOnInteraction: false }}
            onSwiper={(s) => s.autoplay?.start()}
            onAutoplayStop={(s) => s.autoplay?.start()}
            spaceBetween={24}
            slidesPerView={1.1}
            breakpoints={{
              640: { slidesPerView: 1.2, centeredSlides: true },
              768: { slidesPerView: 2, centeredSlides: true },
              1024: { slidesPerView: 3, centeredSlides: false, spaceBetween: 24 },
            }}
            className="!overflow-hidden"
            style={{ overflow: "hidden" }}
          >
            {t.services.map((s) => (
              <SwiperSlide key={s.title}>
                <ServiceCard title={s.title} icon={s.icon} bullets={s.bullets} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </section>

      {/* TESTIMONIOS */}
      <section className="bg-brand-white py-16">
        <h2 className="mx-auto mb-8 max-w-7xl px-4 text-center text-3xl font-heading font-bold text-brand-primary">
          {t.testimonialsTitle}
        </h2>
        <TestimonialsCarousel />
      </section>

      {/* Portal: SOLO escritorio */}
      {!isMobile && docked && dockEl &&
        createPortal(
          <div className="w-full max-w-3xl animate-[fadeSlide_.18s_ease]">
            <SearchBar variant="compact" onSubmit={goListings} />
          </div>,
          dockEl
        )
      }

      <style>{`
        #search-dock { position: relative; z-index: 60; }
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}