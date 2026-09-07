// src/pages/Listings.jsx
import { useEffect, useRef, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FiltersSidebar, { FiltersMobileBar } from "../components/FiltersSidebar.jsx";
import MapPanel from "../components/MapPanel.jsx";
import PortalSearchSummary from "../components/PortalSearchSummary.jsx";
import { useSearch } from "../context/SearchContext.jsx";
import { useLang } from "../context/LangContext.jsx";

// Firestore
import { db } from "../lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";

const OP_MAP = { buy: "Venta", rent: "Renta", stay: "Hospedaje" };

/* ========= Hook: detectar móvil (lg < 1024px) ========= */
function useIsMobile() {
  const get = () =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 1023.98px)").matches
      : false;
  const [isMobile, setIsMobile] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1023.98px)");
    const onChange = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", onChange);
    setIsMobile(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isMobile;
}

/** Campos que el grid muestra como badges por categoría */
const CATEGORY_FIELDS = {
  Departamento: ["bedrooms", "bathrooms", "parking", "floor", "hasElevator", "amenities"],
  Casa: ["bedrooms", "bathrooms", "parking", "floors", "hasPatio", "hasGarden"],
  Terreno: ["front", "depth", "landUse", "corner"],
  Oficina: ["privateOffices", "openSpace", "meetingRooms", "parking", "hasElevator"],
  Bodega: ["clearHeight", "loadingDocks", "ramp", "yard", "power"],
  Hotel: ["rooms", "keys", "stars", "hasRestaurant", "hasPool"],
  Local: ["rentableArea", "bathrooms", "floorNumber", "hasStorage"],
  Otros: ["bulletPoints", "notes"],
};

const FIELD_ICON = {
  bedrooms: { icon: "bed", fmt: (v) => `${v}` },
  bathrooms: { icon: "bathtub", fmt: (v) => `${v}` },
  parking: { icon: "local_parking", fmt: (v) => `${v}` },
  floor: { icon: "layers", fmt: (v) => `${v}` },
  hasElevator: { icon: "elevator", fmt: (v) => (v ? "Elevador" : "") },
  amenities: { icon: "workspace_premium", fmt: (v) => String(v).split(",")[0] || "•" },
  floors: { icon: "stairs", fmt: (v) => `${v}` },
  hasPatio: { icon: "yard", fmt: (v) => (v ? "Patio" : "") },
  hasGarden: { icon: "park", fmt: (v) => (v ? "Jardín" : "") },
  front: { icon: "straighten", fmt: (v) => `${v} m` },
  depth: { icon: "straighten", fmt: (v) => `${v} m` },
  landUse: { icon: "gavel", fmt: (v) => `${v}` },
  corner: { icon: "crop_16_9", fmt: (v) => (v ? "Esquina" : "") },
  privateOffices: { icon: "meeting_room", fmt: (v) => `${v}` },
  openSpace: { icon: "domain", fmt: (v) => `${v} m²` },
  meetingRooms: { icon: "groups_2", fmt: (v) => `${v}` },
  clearHeight: { icon: "height", fmt: (v) => `${v} m` },
  loadingDocks: { icon: "warehouse", fmt: (v) => `${v}` },
  ramp: { icon: "ramp_left", fmt: (v) => (v ? "Rampa" : "") },
  yard: { icon: "forklift", fmt: (v) => `${v} m²` },
  power: { icon: "bolt", fmt: (v) => `${v} kVA` },
  rooms: { icon: "meeting_room", fmt: (v) => `${v}` },
  keys: { icon: "vpn_key", fmt: (v) => `${v}` },
  stars: { icon: "grade", fmt: (v) => `${v}★` },
  hasRestaurant: { icon: "restaurant", fmt: (v) => (v ? "Rest." : "") },
  hasPool: { icon: "pool", fmt: (v) => (v ? "Alberca" : "") },
  rentableArea: { icon: "storefront", fmt: (v) => `${v} m²` },
  floorNumber: { icon: "layers", fmt: (v) => `${v}` },
  hasStorage: { icon: "inventory_2", fmt: (v) => (v ? "Bodega" : "") },
};

const STAY_BADGES = [
  { key: "guests", icon: "groups" },
  { key: "rooms", icon: "meeting_room" },
  { key: "beds", icon: "single_bed" },
  { key: "bathrooms", icon: "bathtub" },
];

/* -------------------------- Utilidades -------------------------- */
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const i18nText = (v, lang = "es") => {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const pick = (x) => (typeof x === "string" && x.trim() ? x : null);
    return pick(v[lang]) ?? pick(v.es) ?? pick(v.en) ?? "";
  }
  return String(v ?? "");
};

function haversineKm(a, b) {
  if (!a || !b) return Infinity;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}

function radiusFromViewportKm(center, ne, sw, expandFactor = 1.6) {
  if (!center || !ne || !sw) return null;
  const r1 = haversineKm(center, { lat: ne.lat, lng: center.lng });
  const r2 = haversineKm(center, { lat: center.lat, lng: ne.lng });
  const r3 = haversineKm(center, { lat: sw.lat, lng: center.lng });
  const r4 = haversineKm(center, { lat: center.lat, lng: sw.lng });
  const base = Math.max(r1, r2, r3, r4);
  return Math.max(5, Math.min(base * expandFactor, 500));
}

/* ========= Helpers ========= */
const isNil = (v) => v == null || v === "";
const numGte = (a, b) => Number.isFinite(Number(a)) && Number(a) >= Number(b);
const containsTxt = (txt, needle) => norm(txt).includes(norm(needle));

/** Lee un campo desde dynamic o directo; permite alias: string | string[] */
function getVal(item, keyOrKeys) {
  const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
  for (const k of keys) {
    const vd = item?.dynamic?.[k];
    if (!isNil(vd)) return vd;
    const vf = item?.[k];
    if (!isNil(vf)) return vf;
  }
  return undefined;
}

/* ============================ Componente ============================ */
export default function Listings() {
  const { filters } = useSearch();
  const { lang } = useLang();
  const [searchParams] = useSearchParams();

  const isMobile = useIsMobile();

  // ----------- URL params -----------
  const urlOpRaw = searchParams.get("op");
  const urlTipo = searchParams.get("tipo");
  const urlQ = (searchParams.get("q") || "").trim();

  // Criterios base (URL) combinados con filtros del Sidebar (Context)
  const opActive = filters.operation ?? (urlOpRaw ? OP_MAP[urlOpRaw] : null);
  const catActive = filters.category ?? (urlTipo || null);
  const dynActive = filters.dynamic ?? {};
  const hospActive = filters.hosp ?? {};

  const [showMap, setShowMap] = useState(false);

  /* === Fuerza lista en móvil (no mapa) sin afectar escritorio === */
  useEffect(() => {
    if (isMobile) setShowMap(false);
  }, [isMobile]);

  // === Sincronización con el mapa ===
  const [visibleIds, setVisibleIds] = useState(new Set());
  const [hoveredId, setHoveredId] = useState(null);

  // -------- Geo filtro derivado de geocoding del texto (q) ----------
  const [geoFilter, setGeoFilter] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const geoDebounceRef = useRef();

  useEffect(() => {
    setVisibleIds(new Set());
    setHoveredId(null);

    if (!urlQ || !window.google?.maps?.Geocoder) {
      setGeoFilter(null);
      return;
    }
    clearTimeout(geoDebounceRef.current);
    geoDebounceRef.current = setTimeout(async () => {
      try {
        setGeoLoading(true);
        const geocoder = new google.maps.Geocoder();
        const res = await geocoder.geocode({ address: urlQ });
        const result = res?.results?.[0];
        if (!result) {
          setGeoFilter(null);
          setGeoLoading(false);
          return;
        }
        const loc = result.geometry?.location;
        const viewport = result.geometry?.viewport;
        const center = loc ? { lat: loc.lat(), lng: loc.lng() } : null;
        let radiusKm = 30;
        if (viewport?.getNorthEast) {
          const ne = viewport.getNorthEast();
          const sw = viewport.getSouthWest();
          radiusKm =
            radiusFromViewportKm(
              center,
              { lat: ne.lat(), lng: ne.lng() },
              { lat: sw.lat(), lng: sw.lng() },
              1.8
            ) || 30;
        } else if (result.types?.includes("country")) radiusKm = 400;
        else if (result.types?.includes("administrative_area_level_1")) radiusKm = 200;
        else if (result.types?.includes("administrative_area_level_2")) radiusKm = 120;
        else if (result.types?.includes("locality") || result.types?.includes("political")) radiusKm = 60;
        else if (result.types?.includes("route") || result.types?.includes("street_address")) radiusKm = 10;

        setGeoFilter(center ? { center, radiusKm } : null);
      } catch {
        setGeoFilter(null);
      } finally {
        setGeoLoading(false);
      }
    }, 250);

    return () => clearTimeout(geoDebounceRef.current);
  }, [urlQ]);

  // ------------------- CARGA DESDE FIRESTORE -------------------
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const svgNoImg = (lng) =>
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='450'>
        <rect width='100%' height='100%' fill='#f3f4f6'/>
        <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#9ca3af' font-family='Arial' font-size='20'>${lng === "en" ? "No image" : "Sin imagen"}</text>
      </svg>`
    );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const colRef = collection(db, "properties");
        const qy = query(colRef, orderBy("createdAt", "desc"));
        const snap = await getDocs(qy);

        const rows = snap.docs.map((d) => {
          const data = d.data() || {};

          const rawOp = (data.op || data.operation || data.operacion || "").toString().trim();
          const opNorm =
            rawOp.toLowerCase() === "stay"
              ? "Hospedaje"
              : rawOp.toLowerCase() === "rent"
              ? "Renta"
              : rawOp.toLowerCase() === "buy"
              ? "Venta"
              : rawOp || null;

          const hospBlock = data.hosp || data.hospedaje || data.dynamic?.hospedaje || {};

          const firstImg =
            (Array.isArray(data.images) && data.images.length
              ? (typeof data.images[0] === "string" ? data.images[0] : data.images[0]?.url)
              : null) || svgNoImg(lang);

          const beds = data.dynamic?.bedrooms ?? null;
          const baths = data.dynamic?.bathrooms ?? null;
          const sqft = data.area != null ? String(data.area) : null;
          const price = data.price;
          const location =
            data.location &&
            Number.isFinite(data.location.lat) &&
            Number.isFinite(data.location.lng)
              ? { lat: data.location.lat, lng: data.location.lng }
              : null;

          const ciudad = data.city || data.ciudad || "";
          const estado = data.state || data.estado || "";
          const pais = data.country || data.pais || "";

          return {
            id: d.id,
            title: data.title || "Propiedad",
            address: data.address || data.normalizedAddress || "",
            description: data.description || "",
            image: firstImg,
            beds,
            baths,
            sqft,
            price,
            location,
            op: opNorm,
            tipo: (data.tipo || data.type || data.category || data.categoria || "").trim() || null,
            dynamic: data.dynamic || {},
            hosp: hospBlock,
            keywords: (data.keywords || []).join(" "),
            ciudad,
            estado,
            pais,
            hasElevator: data.hasElevator ?? data.elevator,
            hasStorage: data.hasStorage,
          };
        });

        if (alive) setProperties(rows);
      } catch (e) {
        console.error("Error leyendo properties:", e);
        if (alive) setProperties([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [lang]);

  // ------------------- FILTROS EN TIEMPO REAL -------------------
  const filtered = useMemo(() => {
    let items = properties;

    if (opActive) {
      items = items.filter((it) => (it.op || "").toLowerCase() === opActive.toLowerCase());
    }
    if (opActive !== "Hospedaje" && catActive) {
      items = items.filter((it) => (it.tipo || "").toLowerCase() === String(catActive).toLowerCase());
    }
    if (urlQ) {
      const needle = norm(urlQ);
      items = items.filter((it) => {
        if (geoFilter && it.location) {
          const dist = haversineKm(geoFilter.center, it.location);
          if (isFinite(dist) && dist <= geoFilter.radiusKm) return true;
        }
        const haystack = norm(
          [
            i18nText(it.address, lang),
            i18nText(it.title, lang),
            i18nText(it.description, lang),
            it.ciudad,
            it.estado,
            it.pais,
            it.keywords,
            it.tipo,
            it.op,
          ]
            .filter(Boolean)
            .join(" ")
        );
        return haystack.includes(needle);
      });
    }
    if (opActive !== "Hospedaje" && catActive) {
      const applyDyn = (it) => {
        const d = dynActive || {};
        if (!d || Object.keys(d).length === 0) return true;

        const aliasByField = {
          hasElevator: ["hasElevator", "elevator"],
          hasStorage: ["hasStorage"],
          rentableArea: ["rentableArea"],
          floorNumber: ["floorNumber"],
          bathrooms: ["bathrooms"],
          bedrooms: ["bedrooms"],
          parking: ["parking"],
          floor: ["floor"],
          floors: ["floors"],
          amenities: ["amenities"],
          front: ["front"],
          depth: ["depth"],
          landUse: ["landUse"],
          corner: ["corner"],
          privateOffices: ["privateOffices"],
          openSpace: ["openSpace"],
          meetingRooms: ["meetingRooms"],
          clearHeight: ["clearHeight"],
          loadingDocks: ["loadingDocks"],
          ramp: ["ramp"],
          yard: ["yard"],
          power: ["power"],
          rooms: ["rooms"],
          keys: ["keys"],
          stars: ["stars"],
          hasRestaurant: ["hasRestaurant"],
          hasPool: ["hasPool"],
        };

        for (const [key, val] of Object.entries(d)) {
          if (isNil(val)) continue;
          const aliases = aliasByField[key] || [key];
          const propVal = getVal(it, aliases);

          if (typeof val === "boolean") {
            if (val === true && !Boolean(propVal)) return false;
          } else if (typeof val === "number") {
            if (!numGte(propVal, val)) return false;
          } else if (typeof val === "string") {
            if (!containsTxt(propVal ?? "", val)) return false;
          }
        }

        if (catActive === "Oficina" && dynActive.hasElevator === true) {
          const elev = getVal(it, ["hasElevator", "elevator"]);
          if (!Boolean(elev)) return false;
        }
        if (catActive === "Local") {
          if (!isNil(dynActive.rentableArea) && !numGte(getVal(it, "rentableArea"), dynActive.rentableArea)) return false;
          if (!isNil(dynActive.bathrooms) && !numGte(getVal(it, "bathrooms"), dynActive.bathrooms)) return false;
          if (!isNil(dynActive.floorNumber) && !containsTxt(getVal(it, "floorNumber") ?? "", dynActive.floorNumber)) return false;
          if (dynActive.hasStorage === true && !Boolean(getVal(it, "hasStorage"))) return false;
        }

        return true;
      };

      items = items.filter(applyDyn);
    }

    if (opActive === "Hospedaje") {
      items = items.filter((it) => {
        const h = { ...(it.hosp || {}), ...(it.dynamic?.hospedaje || {}) };
        for (const [k, v] of Object.entries(hospActive)) {
          if (isNil(v)) continue;
          if (!numGte(h[k], v)) return false;
        }
        return true;
      });
    }

    return items;
  }, [properties, opActive, catActive, urlQ, dynActive, hospActive, geoFilter, lang]);

  // Reset viewport cuando cambian filtros/búsqueda/idioma
  useEffect(() => {
    setVisibleIds(new Set());
    setHoveredId(null);
  }, [opActive, catActive, urlQ, JSON.stringify(dynActive || {}), JSON.stringify(hospActive || {}), lang]);

  useEffect(() => {
    if (!showMap) {
      setVisibleIds(new Set());
      setHoveredId(null);
    }
  }, [showMap]);

  const filteredByViewport = useMemo(() => {
    if (!visibleIds || visibleIds.size === 0) return filtered;
    return filtered.filter((p) => visibleIds.has(p.id));
  }, [filtered, visibleIds]);

  const ordered = useMemo(() => {
    if (!hoveredId) return filteredByViewport;
    const arr = [...filteredByViewport];
    const idx = arr.findIndex((p) => p.id === hoveredId);
    if (idx > 0) {
      const [h] = arr.splice(idx, 1);
      arr.unshift(h);
    }
    return arr;
  }, [filteredByViewport, hoveredId]);

  // Badges
  const buildBadges = (item) => {
    const out = [];
    const isStay = ["hospedaje", "stay"].includes((item.op || "").toLowerCase());
    if (isStay) {
      const src = { ...(item.hosp || {}), ...(item.dynamic?.hospedaje || {}), ...(item.dynamic || {}) };
      STAY_BADGES.forEach(({ key, icon }) => {
        const v = src[key];
        if (v != null && v !== "" && !Number.isNaN(Number(v))) out.push({ icon, text: `${v}` });
      });
      return out.slice(0, 4);
    }

    const allowed = new Set(CATEGORY_FIELDS[item.tipo] || []);
    const d = { ...(item.dynamic || {}), ...item };
    const orderedKeys = ["bedrooms", "bathrooms", "parking", "floor", "floors", "openSpace", "clearHeight", "rentableArea", "hasStorage", "hasElevator"];

    orderedKeys.forEach((k) => {
      if (!allowed.has(k)) return;
      const v = k === "hasElevator" ? (d.hasElevator ?? d.elevator) : d[k];
      const meta = FIELD_ICON[k];
      if (v == null || v === "" || (typeof v === "boolean" && !v)) return;
      const txt = meta?.fmt ? meta.fmt(v) : String(v);
      if (txt) out.push({ icon: meta?.icon || "tune", text: txt });
    });

    if (out.length < 4) {
      Object.entries(d).forEach(([k, v]) => {
        if (out.length >= 4) return;
        if (!allowed.has(k)) return;
        if (orderedKeys.includes(k)) return;
        if (v == null || v === "" || (typeof v === "boolean" && !v)) return;
        const meta = FIELD_ICON[k];
        const txt = meta?.fmt ? meta.fmt(v) : String(v);
        if (txt) out.push({ icon: meta?.icon || "tune", text: txt });
      });
    }
    return out.slice(0, 4);
  };

  const PAGE = 6;
  const [visible, setVisible] = useState(PAGE);
  const sentinelRef = useRef(null);
  const canLoadMore = visible < ordered.length;
  const list = ordered.slice(0, visible);

  useEffect(() => setVisible(PAGE), [showMap, ordered.length]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const root = showMap ? document.querySelector("#cards-scroll") : null;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && canLoadMore) {
          setVisible((v) => Math.min(v + PAGE, ordered.length));
        }
      },
      { root, threshold: 0, rootMargin: "0px 0px 200px 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [showMap, canLoadMore, ordered.length]);

  const [stickTop, setStickTop] = useState(112);
  const [panelHeight, setPanelHeight] = useState(600);

  useEffect(() => {
    const GAP_TOP = 16, GAP_BOTTOM = 16;
    const compute = () => {
      const header = document.getElementById("site-header");
      const footer = document.getElementById("site-footer");
      const headerH = header?.offsetHeight ?? 0;
      const footerH = footer?.offsetHeight ?? 0;
      const top = Math.max(headerH + GAP_TOP, 0);
      setStickTop(top);
      const vh = window.innerHeight || document.documentElement.clientHeight || 0;
      const h = Math.max(vh - top - footerH - GAP_BOTTOM, 320);
      setPanelHeight(h);
    };
    compute();
    window.addEventListener("resize", compute);
    const ro = new ResizeObserver(() => compute());
    const headerEl = document.getElementById("site-header");
    const footerEl = document.getElementById("site-footer");
    if (headerEl) ro.observe(headerEl);
    if (footerEl) ro.observe(footerEl);
    return () => {
      window.removeEventListener("resize", compute);
      ro.disconnect();
    };
  }, []);

  const toSlug = (title, id) =>
    `${String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${id}`;

  const fmtMXN = (val) =>
    typeof val === "number"
      ? val.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })
      : val || "";

  const FALLBACK_MAX = 12;
  const fallbackList = useMemo(() => {
    if (ordered.length > 0 || loading) return [];
    return properties.slice(0, FALLBACK_MAX);
  }, [ordered.length, loading, properties]);

  return (
    <div className="w-full bg-brand-white font-body">
      <PortalSearchSummary />

      {/* Barra horizontal de filtros en móvil (dentro del padding; sin márgenes negativos) */}
      <div className="lg:hidden px-4 pt-4 md:px-8">
        <FiltersMobileBar />
      </div>

      {/* Contenedor: solo flex en ≥lg para evitar columnas “fantasma” en móvil */}
      <div className="w-full px-4 py-6 md:px-8 lg:flex lg:gap-6">
        {/* Sidebar: igual que antes, solo en escritorio */}
        <aside className="hidden lg:block lg:w-[300px]">
          <div className="sticky z-30" style={{ top: stickTop, height: panelHeight, willChange: "top" }}>
            <div className="h-full rounded-2xl border border-brand-fog bg-white shadow-card">
              <div className="h-full overflow-hidden p-4">
                <FiltersSidebar properties={properties} />
              </div>
            </div>
          </div>
        </aside>

        <main className="flex-1">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-heading text-2xl font-bold text-brand-primary">
                {lang === "es" ? "Propiedades" : "Listings"}
              </h2>
              <p className="text-sm text-[#475569]">
                {loading
                  ? (lang === "es" ? "Cargando resultados…" : "Loading results…")
                  : (lang === "es"
                      ? `Mostrando ${list.length} de ${ordered.length} resultados${geoLoading ? " (ubicando…)" : ""}`
                      : `Showing ${list.length} of ${ordered.length} results${geoLoading ? " (locating…)" : ""}`)}
              </p>
            </div>

            {/* Tabs lista/mapa: en móvil oculto el botón de mapa */}
            <div className="flex items-center gap-2 border-b border-brand-fog">
              <button
                onClick={() => setShowMap(false)}
                className={`px-4 py-2 text-sm font-heading font-semibold transition ${
                  !showMap ? "border-b-2 border-brand-primary text-brand-primary" : "text-[#475569] hover:text-[#0f172a]"
                }`}
              >
                {lang === "es" ? "Lista" : "List"}
              </button>
              {!isMobile && (
                <button
                  onClick={() => setShowMap(true)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-heading font-semibold transition ${
                    showMap ? "border-b-2 border-brand-primary text-brand-primary" : "text-[#475569] hover:text-[#0f172a]"
                  }`}
                >
                  <span className="material-symbols-outlined text-base">map</span> {lang === "es" ? "Mapa" : "Map"}
                </button>
              )}
            </div>
          </div>

          <div className="lg:flex lg:gap-6">
            <div className={`${showMap ? "lg:basis-1/2" : "lg:basis-full"} transition-all duration-500`}>
              <div
                id={showMap ? "cards-scroll" : undefined}
                className={`${showMap ? "pr-4 -mr-4 overflow-auto" : ""}`}
                style={showMap ? { scrollbarWidth: "thin", maxHeight: panelHeight } : undefined}
              >
                {!loading && ordered.length === 0 && (
                  <div className="mb-6 rounded-xl border border-brand-fog bg-white p-6 text-center text-sm text-[#64748b]">
                    {lang === "es" ? "No hay propiedades que coincidan con tu búsqueda." : "No listings match your search."}
                  </div>
                )}

                <div className={`grid gap-6 grid-cols-1 md:grid-cols-2 ${!showMap ? "xl:grid-cols-3" : ""}`}>
                  {list.map((p) => {
                    const titleTxt = i18nText(p.title, lang) || "—";
                    const addressTxt = i18nText(p.address, lang);
                    const slug = toSlug(titleTxt, p.id);
                    const priceText = fmtMXN(p.price);
                    const badges = buildBadges(p);
                    const isHovered = p.id === hoveredId;

                    return (
                      <Link
                        key={p.id}
                        to={`/property/${slug}`}
                        className={`group block overflow-hidden rounded-xl border bg-white shadow-card focus:outline-none focus:ring-2 focus:ring-brand-primary/60 ${
                          isHovered ? "border-brand-primary ring-1 ring-brand-primary" : "border-brand-fog"
                        }`}
                      >
                        <div className="h-56 w-full bg-cover bg-center" style={{ backgroundImage: `url("${p.image}")` }} />
                        <div className="p-4">
                          <p className="text-lg font-heading font-bold text-[#0f172a]">{priceText}</p>
                          <p className="font-medium text-[#334155]">{titleTxt}</p>
                          {addressTxt && <p className="mt-1 text-sm text-[#64748b]">{addressTxt}</p>}
                          {badges.length > 0 && (
                            <div className="mt-3 flex items-center gap-3 border-t pt-3 text-sm text-[#64748b]">
                              {badges.map((b, i) => (
                                <span key={i} className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-base">{b.icon}</span>
                                  {b.text}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div ref={sentinelRef} className="h-12 w-full" />

                {fallbackList.length > 0 && (
                  <div className="mt-6">
                    <h3 className="mb-3 text-base font-heading font-bold text-brand-primary">
                      {lang === "es" ? "También te pueden interesar" : "You might also like"}
                    </h3>
                    <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                      {fallbackList.map((p) => {
                        const titleTxt = i18nText(p.title, lang) || "—";
                        const addressTxt = i18nText(p.address, lang);
                        const slug = toSlug(titleTxt, p.id);
                        const priceText = fmtMXN(p.price);
                        const badges = buildBadges(p);
                        return (
                          <Link
                            key={`fb-${p.id}`}
                            to={`/property/${slug}`}
                            className="group block overflow-hidden rounded-xl border border-brand-fog bg-white shadow-card focus:outline-none focus:ring-2 focus:ring-brand-primary/60"
                          >
                            <div className="h-56 w-full bg-cover bg-center" style={{ backgroundImage: `url("${p.image}")` }} />
                            <div className="p-4">
                              <p className="text-lg font-heading font-bold text-[#0f172a]">{priceText}</p>
                              <p className="font-medium text-[#334155]">{titleTxt}</p>
                              {addressTxt && <p className="mt-1 text-sm text-[#64748b]">{addressTxt}</p>}
                              {badges.length > 0 && (
                                <div className="mt-3 flex items-center gap-3 border-t pt-3 text-sm text-[#64748b]">
                                  {badges.map((b, i) => (
                                    <span key={i} className="flex items-center gap-1">
                                      <span className="material-symbols-outlined text-base">{b.icon}</span>
                                      {b.text}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Panel de mapa (idéntico en escritorio; oculto en móvil) */}
            {showMap && (
              <div className="hidden lg:block lg:basis-1/2">
                <div className="sticky z-30" style={{ top: stickTop, height: panelHeight, willChange: "top" }}>
                  <MapPanel
                    showMap={showMap}
                    items={filtered}
                    className="h-full"
                    onVisibleChange={(ids) => setVisibleIds(new Set(ids))}
                    onMarkerHover={(id) => setHoveredId(id)}
                  />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}