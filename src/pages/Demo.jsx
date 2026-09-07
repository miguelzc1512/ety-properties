// src/pages/Demo.jsx
import { useEffect, useMemo, useState, useRef, lazy, Suspense } from "react";
import { Link } from "react-router-dom";

const MapPanelGoogle = lazy(() => import("../components/MapPanelGoogle.jsx"));

const svgFallback = (txt = "Sin imagen") =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='700'>
      <rect width='100%' height='100%' fill='#f3f4f6'/>
      <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'
        fill='#9ca3af' font-family='Arial' font-size='24'>${txt}</text>
    </svg>`
  );

const u = (path) => `${path}&auto=format&fit=crop&w=1600&q=70`;

const fakeProperties = [
  {
    id: "1",
    title: "Departamento en Roma Norte",
    address: "Querétaro 123, Ciudad de México",
    tipo: "Departamento",
    op: "Venta",
    price: 4200000,
    image: u("https://plus.unsplash.com/premium_photo-1684175656320-5c3f701c082c?ixlib=rb-4.1.0"),
    dynamic: { bedrooms: 2, bathrooms: 2, parking: 1, floor: 3 },
  },
  {
    id: "2",
    title: "Casa en Coyoacán",
    address: "Francisco Sosa 75, CDMX",
    tipo: "Casa",
    op: "Venta",
    price: 8900000,
    image: u("https://images.unsplash.com/photo-1650901273050-ca6d97c4efec?ixlib=rb-4.1.0"),
    dynamic: { bedrooms: 3, bathrooms: 2, parking: 2, hasGarden: true },
  },
  {
    id: "3",
    title: "Loft en Condesa",
    address: "Mazatlán 45, CDMX",
    tipo: "Departamento",
    op: "Renta",
    price: 26000,
    image: u("https://images.unsplash.com/photo-1625707695772-5dd6c1f9c107?ixlib=rb-4.1.0"),
    dynamic: { bedrooms: 1, bathrooms: 1, floor: 2, hasElevator: true },
  },
  {
    id: "4",
    title: "Local comercial en Polanco",
    address: "Masaryk 112, CDMX",
    tipo: "Local",
    op: "Renta",
    price: 48000,
    image: u("https://plus.unsplash.com/premium_photo-1664304066233-80febd2729b2?ixlib=rb-4.1.0"),
    dynamic: { rentableArea: 85, hasStorage: false },
  },
  {
    id: "5",
    title: "Penthouse en Santa Fe",
    address: "Vasco de Quiroga 3900, CDMX",
    tipo: "Departamento",
    op: "Venta",
    price: 12500000,
    image: u("https://images.unsplash.com/photo-1615874959474-d609969a20ed?ixlib=rb-4.0.3"),
    dynamic: { bedrooms: 3, bathrooms: 3, parking: 2, hasElevator: true },
  },
  {
    id: "6",
    title: "Terreno en Valle de Bravo",
    address: "Calle del Lago, Valle de Bravo",
    tipo: "Terreno",
    op: "Venta",
    price: 3400000,
    image:
      "https://images.unsplash.com/photo-1500062440886-9ccc3b842af8?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=2070",
    dynamic: { front: 25, depth: 40, landUse: "Habitacional" },
  },
];

const FIELD_ICON = {
  bedrooms: { icon: "bed" },
  bathrooms: { icon: "bathtub" },
  parking: { icon: "local_parking" },
  floor: { icon: "layers" },
  hasGarden: { icon: "park" },
  hasElevator: { icon: "elevator" },
  rentableArea: { icon: "storefront" },
  front: { icon: "straighten" },
  depth: { icon: "straighten" },
  landUse: { icon: "gavel" },
};

const fmtMXN = (val) =>
  typeof val === "number"
    ? val.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })
    : val || "";

const getBadges = (dyn = {}) =>
  Object.entries(dyn)
    .filter(([_, v]) => v)
    .slice(0, 4)
    .map(([k, v]) => ({
      icon: FIELD_ICON[k]?.icon || "tune",
      text: typeof v === "boolean" ? (v ? k.replace("has", "") : "") : v,
    }));

function SafeImg({ src, alt, className, style }) {
  const [imgSrc, setImgSrc] = useState(src || svgFallback());
  useEffect(() => setImgSrc(src || svgFallback()), [src]);
  return (
    <img
      src={imgSrc}
      alt={alt || ""}
      className={className}
      style={style}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setImgSrc(svgFallback("Imagen no disponible"))}
    />
  );
}

function generateRandomPins() {
  const baseLat = 19.4326;
  const baseLng = -99.1332;
  return fakeProperties.map((p) => ({
    ...p,
    location: {
      lat: baseLat + (Math.random() - 0.5) * 0.2,
      lng: baseLng + (Math.random() - 0.5) * 0.2,
    },
  }));
}

/* ========= MODAL ========= */
function DemoModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl max-w-sm mx-4 p-8 text-center animate-fadeIn"
      >
        <span className="material-symbols-outlined text-brand-primary text-5xl mb-3">info</span>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          Navegación deshabilitada
        </h3>
        <p className="text-gray-600 mb-6">
          Visita la página original para poder navegar e interactuar con los enlaces.
        </p>
        <button
          onClick={onClose}
          className="px-5 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary/90"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}

/* ========= COMPONENTE PRINCIPAL ========= */
export default function DemoListings() {
  const [showMap, setShowMap] = useState(false);
  const [visible, setVisible] = useState(6);
  const sentinelRef = useRef(null);
  const [pins] = useState(generateRandomPins());
  const canLoadMore = visible < pins.length;
  const list = useMemo(() => pins.slice(0, visible), [visible, pins]);

  const [modalOpen, setModalOpen] = useState(false);
  const openModal = (e) => {
    e.preventDefault();
    setModalOpen(true);
  };

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && canLoadMore) {
          setVisible((v) => Math.min(v + 3, pins.length));
        }
      },
      { threshold: 0.1 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [canLoadMore, pins.length]);

  const stickTop = 100;
  const panelHeight = 600;

  return (
    <>
      {/* === CAPA INVISIBLE SOBRE HEADER Y FOOTER === */}
      <div
        className="fixed top-0 left-0 w-full h-[120px] z-[98] cursor-pointer"
        onClick={openModal}
      />
      <div
        className="fixed bottom-0 left-0 w-full h-[160px] z-[98] cursor-pointer"
        onClick={openModal}
      />

      <div className="w-full bg-brand-white font-body px-4 py-8 md:px-8 overflow-hidden relative z-[1]">
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-primary">Propiedades (demo)</h2>
            <p className="text-sm text-[#475569]">
              Mostrando {list.length} de {pins.length} resultados
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 border-b border-brand-fog md:mt-0">
            <button
              onClick={() => setShowMap(false)}
              className={`px-4 py-2 text-sm font-heading font-semibold transition ${
                !showMap ? "border-b-2 border-brand-primary text-brand-primary" : "text-[#475569]"
              }`}
            >
              Lista
            </button>
            <button
              onClick={() => setShowMap(true)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-heading font-semibold transition ${
                showMap ? "border-b-2 border-brand-primary text-brand-primary" : "text-[#475569]"
              }`}
            >
              <span className="material-symbols-outlined text-base">map</span> Mapa
            </button>
          </div>
        </div>

        <div className="lg:flex lg:gap-6">
          <div className={`${showMap ? "lg:basis-1/2" : "lg:basis-full"} transition-all duration-500`}>
            <div
              id={showMap ? "cards-scroll" : undefined}
              className={`${showMap ? "pr-4 -mr-4 overflow-auto" : ""}`}
              style={showMap ? { scrollbarWidth: "thin", maxHeight: panelHeight } : undefined}
            >
              <div
                className={`grid gap-6 grid-cols-1 md:grid-cols-2 ${
                  !showMap ? "xl:grid-cols-3" : "xl:grid-cols-2"
                }`}
              >
                {list.map((p) => {
                  const badges = getBadges(p.dynamic);
                  return (
                    <Link
                      key={p.id}
                      to="#"
                      onClick={openModal}
                      className="group block overflow-hidden rounded-xl border border-brand-fog bg-white shadow-card transition-shadow hover:shadow-lg"
                    >
                      <SafeImg
                        src={p.image}
                        alt={p.title}
                        className="h-56 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="p-4">
                        <p className="text-lg font-heading font-bold text-[#0f172a]">{fmtMXN(p.price)}</p>
                        <p className="font-medium text-[#334155]">{p.title}</p>
                        <p className="mt-1 text-sm text-[#64748b]">{p.address}</p>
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
            </div>
          </div>

          {showMap && (
            <div className="hidden lg:block lg:basis-1/2">
              <div className="sticky z-30" style={{ top: stickTop, height: panelHeight, willChange: "top" }}>
                <Suspense fallback={<div className="h-full grid place-items-center">Cargando mapa…</div>}>
                  <MapPanelGoogle items={pins} onMarkerClick={openModal} />
                </Suspense>
              </div>
            </div>
          )}
        </div>
      </div>

      <DemoModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
