// src/components/SearchBar.jsx
import { useState, useEffect, useRef, Fragment } from "react";
import { Listbox } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import { useLang } from "../context/LangContext.jsx";

/* ========================= Textos ES / EN ========================= */
const I18N = {
  tabs: {
    buy: { es: "Comprar", en: "Buy" },
    rent: { es: "Rentar", en: "Rent" },
    buy_rent: { es: "Compra/Renta", en: "Buy/Rent" },
    stay: { es: "Hospedaje", en: "Accommodations" },
  },
  placeholders: {
    stay: { es: "Destino o zona de hospedaje", en: "Destination or Accommodation area" },
    search: { es: "Ingresa ubicaciones (ej: Ciudad de México)", en: "Enter locations (e.g., Mexico City)" },
  },
  button: { es: "Buscar", en: "Search" },
};

/** Tipos base:
 *  - `id` SIEMPRE en español (lo que se manda a /listings?tipo=)
 *  - `label` por idioma para mostrar en UI
 */
const TIPOS = [
  { id: "Departamento", label: { es: "Departamento", en: "Apartment" }, icon: "apartment" },
  { id: "Casa", label: { es: "Casa", en: "House" }, icon: "home" },
  { id: "Casa en condominio", label: { es: "Casa en condominio", en: "Condominium House" }, icon: "gite" },
  { id: "Duplex", label: { es: "Duplex", en: "Duplex" }, icon: "holiday_village" },
  { id: "Terreno/lote", label: { es: "Terreno/lote", en: "Land / Lot" }, icon: "terrain" },
  { id: "Rancho", label: { es: "Rancho", en: "Ranch" }, icon: "agriculture" },
  { id: "Edificio", label: { es: "Edificio", en: "Building" }, icon: "location_city" },
  { id: "Oficina", label: { es: "Oficina", en: "Office" }, icon: "business_center" },
  { id: "Oficina comercial", label: { es: "Oficina comercial", en: "Commercial Office" }, icon: "business_center" },
  { id: "Local comercial", label: { es: "Local comercial", en: "Retail / Shop" }, icon: "storefront" },
  { id: "Local en centro comercial", label: { es: "Local en centro comercial", en: "Mall Shop" }, icon: "storefront" },
  { id: "Bodega comercial", label: { es: "Bodega comercial", en: "Warehouse" }, icon: "warehouse" },
  { id: "Nave industrial", label: { es: "Nave industrial", en: "Industrial Building" }, icon: "factory" },
  { id: "Propiedad productiva", label: { es: "Propiedad productiva", en: "Productive Property" }, icon: "precision_manufacturing" },
  { id: "Escuela", label: { es: "Escuela", en: "School" }, icon: "school" },
  { id: "Hotel", label: { es: "Hotel", en: "Hotel" }, icon: "hotel" },
  { id: "Villas/bungalow", label: { es: "Villas/bungalow", en: "Villas / Bungalow" }, icon: "holiday_village" },
  { id: "Aulas de capacitación", label: { es: "Aulas de capacitación", en: "Training Rooms" }, icon: "school" },
  { id: "Auditorios", label: { es: "Auditorios", en: "Auditoriums" }, icon: "theaters" },
  { id: "Locaciones", label: { es: "Locaciones", en: "Locations" }, icon: "movie" },
  { id: "Aportación venta/renta", label: { es: "Aportación venta/renta", en: "Contribution Buy/Rent" }, icon: "handshake" },
  { id: "Otros", label: { es: "Otros", en: "Other" }, icon: "more_horiz" },
];

export default function SearchBar({ variant = "hero", onSubmit }) {
  const { lang } = useLang(); // "es" | "en"

  const [op, setOp] = useState("buy"); // "buy" | "rent" | "stay"
  const [tipo, setTipo] = useState(TIPOS[0]); // objeto de TIPOS

  // Autocomplete (Google Places)
  const inputRef = useRef(null);
  const acRef = useRef(null);
  const [qVal, setQVal] = useState("");

  // Si entras a hospedaje, deselecciona tipo
  useEffect(() => {
    if (op === "stay") setTipo(null);
    else if (!tipo) setTipo(TIPOS[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [op]);

  useEffect(() => {
    let cancelled = false;

    async function attachAutocomplete() {
      if (!window.google?.maps) return;
      try {
        if (!window.google.maps.places?.Autocomplete) {
          await window.google.maps.importLibrary?.("places");
        }
      } catch { /* noop */ }

      if (cancelled || !inputRef.current || !window.google?.maps?.places?.Autocomplete) return;

      acRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ["geocode"],
        fields: ["formatted_address", "geometry", "place_id"],
      });

      acRef.current.addListener("place_changed", () => {
        const place = acRef.current?.getPlace?.();
        const addr = place?.formatted_address || inputRef.current.value || "";
        setQVal(addr);
      });
    }

    const id = setInterval(() => {
      if (window.google?.maps) {
        clearInterval(id);
        attachAutocomplete();
      }
    }, 100);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // ====== Estilos según variante (hero vs compact/portal) ======
  const isHero = variant === "hero";
  const withTypeCol = op !== "stay";

  // Wrapper
  const wrap = isHero
    ? "rounded-3xl bg-white p-3 shadow-xl ring-1 ring-brand-fog backdrop-blur"
    : // Compact: sobrio, delgado, sin ocupar el header
    "rounded-xl border border-brand-fog/80 bg-white/90 shadow-sm backdrop-blur px-2 py-1";

  // Layout del formulario:
  //   - Hero: tu layout original
  //   - Compact: mismo grid de desktop que tenías, pero con gaps/paddings discretos
  const form = isHero
    ? `mt-3 grid items-stretch gap-3 rounded-2xl border border-brand-fog p-2 ${withTypeCol
      ? "grid-cols-1 md:grid-cols-[240px,1fr,180px]"
      : "grid-cols-1 md:grid-cols-[1fr,180px]"
    }`
    : withTypeCol
      ? "grid md:grid-cols-[220px,1fr,140px] grid-cols-1 gap-2"
      : "grid md:grid-cols-[1fr,140px] grid-cols-1 gap-2";

  // Tamaños por variante (sin tocar escritorio en hero)
  const fieldH = isHero ? "h-12" : "h-10";
  const textSize = isHero ? "text-[15px]" : "text-sm";
  const iconPadL = isHero ? "pl-4" : "pl-3";
  const inputPadL = isHero ? "pl-12" : "pl-10";
  const btnPx = isHero ? "px-6" : "px-4";

  const navigate = useNavigate();
  const buildQuery = (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v != null && String(v).trim() !== "") qs.set(k, String(v).trim());
    });
    return `?${qs.toString()}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      op,                          // "buy" | "rent" | "stay"
      // 👇 Mandamos SIEMPRE el id en ES para que Listings filtre bien
      tipo: withTypeCol ? tipo?.id : null,
      q: qVal.trim(),
    };

    onSubmit?.(payload);
    navigate(`/listings${buildQuery(payload)}`);
  };

  const inputPlaceholder =
    op === "stay" ? I18N.placeholders.stay[lang] : I18N.placeholders.search[lang];

  return (
    <div className={wrap}>
      {/* Tabs: solo en Hero (idéntico a tu diseño) */}
      {isHero && (
        <div className="flex flex-wrap items-center gap-2 px-2 pt-1">
          {[
            { value: "buy", label: I18N.tabs.buy[lang] },
            { value: "rent", label: I18N.tabs.rent[lang] },
            { value: "buy_rent", label: I18N.tabs.buy_rent[lang] },
            { value: "stay", label: I18N.tabs.stay[lang] },
          ].map((t) => (
            <label
              key={t.value}
              className="relative cursor-pointer select-none rounded-2xl px-5 py-2 text-base font-heading font-semibold text-[#334155] transition hover:bg-brand-fog/40"
            >
              <input
                type="radio"
                name="op"
                className="peer/tab absolute left-[-9999px]"
                checked={op === t.value}
                onChange={() => setOp(t.value)}
              />
              {t.label}
              <span className="pointer-events-none absolute inset-x-1 bottom-0 mx-auto block h-0.5 w-10 scale-x-0 rounded-full bg-brand-primary transition peer-checked/tab:scale-x-100" />
            </label>
          ))}
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit} className={form}>
        {/* Tipo (oculto en hospedaje) */}
        {withTypeCol && (
          <div className="relative">
            <span className={`pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center ${iconPadL} text-[#6b7280]`}>
              <span className="material-symbols-outlined">{tipo?.icon}</span>
            </span>

            <Listbox value={tipo} onChange={setTipo}>
              <div className="relative">
                <Listbox.Button
                  className={`flex ${fieldH} w-full items-center rounded-xl border border-brand-fog bg-white ${isHero ? "pl-12" : "pl-10"} pr-9 ${textSize} font-medium text-[#0f172a] shadow-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/50`}
                >
                  {tipo?.label?.[lang]}
                  <span className="material-symbols-outlined pointer-events-none absolute right-3 text-[#6b7280]">
                    expand_more
                  </span>
                </Listbox.Button>

                <Listbox.Options
                  modal={false}
                  className="absolute z-20 mt-1 w-full rounded-xl border border-brand-fog bg-white py-1 shadow-lg focus:outline-none"
                >
                  {TIPOS.map((t) => (
                    <Listbox.Option key={t.id} value={t} as={Fragment}>
                      {({ active, selected }) => (
                        <li
                          className={`flex cursor-pointer items-center gap-2 px-4 py-2 ${textSize} ${active ? "bg-brand-sand/40 text-brand-primary" : "text-[#1f2937]"
                            } ${selected ? "font-heading font-semibold" : ""}`}
                        >
                          <span className="material-symbols-outlined">{t.icon}</span>
                          {t.label[lang]}
                        </li>
                      )}
                    </Listbox.Option>
                  ))}
                </Listbox.Options>
              </div>
            </Listbox>
          </div>
        )}

        {/* Búsqueda con Google Places Autocomplete (texto libre permitido) */}
        <div className="relative">
          <div className={`pointer-events-none absolute inset-y-0 left-0 flex items-center ${iconPadL} text-[#6b7280]`}>
            <span className="material-symbols-outlined">search</span>
          </div>
          <input
            ref={inputRef}
            name="q"
            value={qVal}
            onChange={(e) => setQVal(e.target.value)}
            placeholder={inputPlaceholder}
            aria-label={inputPlaceholder}
            className={`${fieldH} w-full rounded-xl border border-brand-fog bg-white ${inputPadL} pr-4 ${textSize} text-[#0f172a] outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/50`}
            autoComplete="off"
            inputMode="search"
            enterKeyHint="search"
          />
        </div>

        {/* Botón */}
        <button
          type="submit"
          className={`${fieldH} rounded-xl ${btnPx} font-heading ${textSize} font-extrabold text-white shadow-md transition hover:opacity-90 active:scale-[0.99] bg-brand-primary`}
          title={I18N.button[lang]}
        >
          {I18N.button[lang]}
        </button>
      </form>
    </div>
  );
}