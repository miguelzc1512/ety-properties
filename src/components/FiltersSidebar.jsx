// src/components/FiltersSidebar.jsx
import React, { useMemo } from "react";
import { useSearch } from "../context/SearchContext.jsx";
import { useLang } from "../context/LangContext.jsx";
import { useLocation, useNavigate } from "react-router-dom";

/* ========= I18N estático ========= */
const I18N = {
  title: { es: "Filtros", en: "Filters" },
  operation: { es: "Operación", en: "Operation" },
  category: { es: "Categoría", en: "Category" },
  any: { es: "Cualquiera", en: "Any" },
  minimumTag: { es: "(mínimo)", en: "(minimum)" },
  stayBlock: { es: "Características de hospedaje (mínimos)", en: "Stay features (minimums)" },
  clear: { es: "Limpiar filtros", en: "Clear filters" },
  stay: {
    guests: { es: "Huéspedes", en: "Guests" },
    rooms: { es: "Habitaciones", en: "Rooms" },
    beds: { es: "Camas", en: "Beds" },
    bathrooms: { es: "Baños", en: "Bathrooms" },
  },
  ops: [
    { value: "Venta", label: { es: "Venta", en: "Buy" } },
    { value: "Renta", label: { es: "Renta", en: "Rent" } },
    { value: "Compra/Renta", label: { es: "Compra/Renta", en: "Buy/Rent" } },
    { value: "Hospedaje", label: { es: "Hospedaje", en: "Accommodation" } },
  ],
};

/* ========= PRESETS ========= */
const MIN_INT = [null, 1, 2, 3, 4, 5, 6, 8, 10];
const MIN_HALF = [null, 1, 1.5, 2, 2.5, 3, 4];
const MIN_FLOORS = [null, 1, 2, 3, 4, 5, 10];
const MIN_FLOOR_IDX = [null, 1, 2, 3, 5, 10, 20];
const MIN_M2_SMALL = [null, 20, 50, 80, 100, 150, 200, 300];
const MIN_M2_MED = [null, 100, 200, 300, 500, 800, 1000, 2000];
const MIN_HEIGHT = [null, 6, 8, 10, 12, 14];
const MIN_DOCKS = [null, 1, 2, 4, 6, 8];
const MIN_KVA = [null, 30, 50, 75, 100, 150, 300];

/* ========= CAMPOS DINÁMICOS ========= */
const CATEGORY_FIELDS = {
  Departamento: [
    { name: "bedrooms", label: { es: "Recámaras", en: "Bedrooms" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "parking", label: { es: "Estacionamientos", en: "Parking" }, type: "number" },
    { name: "floor", label: { es: "Piso (nivel)", en: "Floor (level)" }, type: "number" },
    { name: "hasElevator", label: { es: "Elevador", en: "Elevator" }, type: "boolean" },
    { name: "amenities", label: { es: "Amenidades (coma)", en: "Amenities (comma)" }, type: "text" },
  ],
  Casa: [
    { name: "bedrooms", label: { es: "Recámaras", en: "Bedrooms" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "parking", label: { es: "Estacionamientos", en: "Parking" }, type: "number" },
    { name: "floors", label: { es: "Niveles/Pisos", en: "Floors" }, type: "number" },
    { name: "hasPatio", label: { es: "Patio", en: "Patio" }, type: "boolean" },
    { name: "hasGarden", label: { es: "Jardín", en: "Garden" }, type: "boolean" },
  ],
  "Casa en condominio": [
    { name: "bedrooms", label: { es: "Recámaras", en: "Bedrooms" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "parking", label: { es: "Estacionamientos", en: "Parking" }, type: "number" },
    { name: "floors", label: { es: "Niveles/Pisos", en: "Floors" }, type: "number" },
    { name: "hasPatio", label: { es: "Patio", en: "Patio" }, type: "boolean" },
    { name: "hasGarden", label: { es: "Jardín", en: "Garden" }, type: "boolean" },
    { name: "amenities", label: { es: "Amenidades (coma)", en: "Amenities (comma)" }, type: "text" },
  ],
  Duplex: [
    { name: "bedrooms", label: { es: "Recámaras", en: "Bedrooms" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "parking", label: { es: "Estacionamientos", en: "Parking" }, type: "number" },
    { name: "floor", label: { es: "Piso (nivel)", en: "Floor (level)" }, type: "number" },
    { name: "hasElevator", label: { es: "Elevador", en: "Elevator" }, type: "boolean" },
  ],
  "Terreno/lote": [
    { name: "front", label: { es: "Frente (m)", en: "Front (m)" }, type: "number" },
    { name: "depth", label: { es: "Fondo (m)", en: "Depth (m)" }, type: "number" },
    { name: "landUse", label: { es: "Uso de suelo", en: "Land use" }, type: "text" },
    { name: "corner", label: { es: "Esquina", en: "Corner" }, type: "boolean" },
  ],
  Rancho: [
    { name: "totalArea", label: { es: "Superficie total (m²)", en: "Total area (m²)" }, type: "number" },
    { name: "builtArea", label: { es: "Área construida (m²)", en: "Built area (m²)" }, type: "number" },
    { name: "hasStables", label: { es: "Caballerizas", en: "Stables" }, type: "boolean" },
    { name: "hasWaterAccess", label: { es: "Acceso a agua", en: "Water access" }, type: "boolean" },
  ],
  Oficina: [
    { name: "privateOffices", label: { es: "Privados", en: "Private offices" }, type: "number" },
    { name: "openSpace", label: { es: "Área abierta (m²)", en: "Open space (m²)" }, type: "number" },
    { name: "meetingRooms", label: { es: "Salas", en: "Meeting rooms" }, type: "number" },
    { name: "parking", label: { es: "Cajones", en: "Parking" }, type: "number" },
    { name: "hasElevator", label: { es: "Elevador", en: "Elevator" }, type: "boolean" },
  ],
  "Oficina comercial": [
    { name: "privateOffices", label: { es: "Privados", en: "Private offices" }, type: "number" },
    { name: "openSpace", label: { es: "Área abierta (m²)", en: "Open space (m²)" }, type: "number" },
    { name: "meetingRooms", label: { es: "Salas", en: "Meeting rooms" }, type: "number" },
    { name: "parking", label: { es: "Cajones", en: "Parking" }, type: "number" },
    { name: "hasElevator", label: { es: "Elevador", en: "Elevator" }, type: "boolean" },
  ],
  Edificio: [
    { name: "floors", label: { es: "Niveles/Pisos", en: "Floors" }, type: "number" },
    { name: "rentableArea", label: { es: "Superficie rentable (m²)", en: "Rentable area (m²)" }, type: "number" },
    { name: "parking", label: { es: "Cajones", en: "Parking" }, type: "number" },
    { name: "hasElevator", label: { es: "Elevador", en: "Elevator" }, type: "boolean" },
  ],
  "Bodega comercial": [
    { name: "clearHeight", label: { es: "Altura libre (m)", en: "Clear height (m)" }, type: "number" },
    { name: "loadingDocks", label: { es: "Andenes de carga", en: "Loading docks" }, type: "number" },
    { name: "ramp", label: { es: "Rampa de acceso", en: "Access ramp" }, type: "boolean" },
    { name: "yard", label: { es: "Patio maniobras (m²)", en: "Yard (m²)" }, type: "number" },
    { name: "power", label: { es: "Capacidad eléctrica (kVA)", en: "Power capacity (kVA)" }, type: "number" },
  ],
  Hotel: [
    { name: "rooms", label: { es: "Habitaciones", en: "Rooms" }, type: "number" },
    { name: "keys", label: { es: "Llaves (keys)", en: "Keys" }, type: "number" },
    { name: "stars", label: { es: "Estrellas", en: "Stars" }, type: "number" },
    { name: "hasRestaurant", label: { es: "Restaurante", en: "Restaurant" }, type: "boolean" },
    { name: "hasPool", label: { es: "Alberca", en: "Pool" }, type: "boolean" },
  ],
  "Villas/bungalow": [
    { name: "bedrooms", label: { es: "Recámaras", en: "Bedrooms" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "units", label: { es: "Unidades", en: "Units" }, type: "number" },
    { name: "hasPool", label: { es: "Alberca", en: "Pool" }, type: "boolean" },
  ],
  "Local comercial": [
    { name: "rentableArea", label: { es: "Superficie rentable (m²)", en: "Rentable area (m²)" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "floorNumber", label: { es: "Nivel (PB, 1, 2, Sótano)", en: "Level (GF, 1, 2, Basement)" }, type: "text" },
    { name: "hasStorage", label: { es: "Bodega/almacén", en: "Storage" }, type: "boolean" },
  ],
  "Local en centro comercial": [
    { name: "rentableArea", label: { es: "Superficie rentable (m²)", en: "Rentable area (m²)" }, type: "number" },
    { name: "bathrooms", label: { es: "Baños", en: "Bathrooms" }, type: "number" },
    { name: "floorNumber", label: { es: "Nivel (PB, 1, 2, Sótano)", en: "Level (GF, 1, 2, Basement)" }, type: "text" },
    { name: "hasStorage", label: { es: "Bodega/almacén", en: "Storage" }, type: "boolean" },
  ],
  "Nave industrial": [
    { name: "clearHeight", label: { es: "Altura libre (m)", en: "Clear height (m)" }, type: "number" },
    { name: "loadingDocks", label: { es: "Andenes de carga", en: "Loading docks" }, type: "number" },
    { name: "ramp", label: { es: "Rampa de acceso", en: "Access ramp" }, type: "boolean" },
    { name: "yard", label: { es: "Patio maniobras (m²)", en: "Yard (m²)" }, type: "number" },
    { name: "power", label: { es: "Capacidad eléctrica (kVA)", en: "Power capacity (kVA)" }, type: "number" },
  ],
  "Propiedad productiva": [
    { name: "bullets", label: { es: "Cualidades productivas (líneas)", en: "Productive features (lines)" }, type: "text" },
  ],
  Escuela: [
    { name: "capacity", label: { es: "Capacidad (alumnos)", en: "Capacity (students)" }, type: "number" },
    { name: "classrooms", label: { es: "Aulas", en: "Classrooms" }, type: "number" },
    { name: "parking", label: { es: "Estacionamientos", en: "Parking" }, type: "number" },
    { name: "hasPlayground", label: { es: "Patio / Área cívica", en: "Playground / Civic area" }, type: "boolean" },
    { name: "hasCafeteria", label: { es: "Cafetería", en: "Cafeteria" }, type: "boolean" },
  ],
  /* ===== NUEVO: AULAS DE CAPACITACIÓN ===== */
  "Aulas de capacitación": [
    { name: "capacity", label: { es: "Capacidad (personas)", en: "Capacity (people)" }, type: "number" },
    { name: "area", label: { es: "Superficie (m²)", en: "Area (m²)" }, type: "number" },
    { name: "hasProjector", label: { es: "Proyector", en: "Projector" }, type: "boolean" },
    { name: "hasSoundSystem", label: { es: "Sistema de sonido", en: "Sound system" }, type: "boolean" },
    { name: "hasAirConditioning", label: { es: "Aire acondicionado", en: "Air conditioning" }, type: "boolean" },
    { name: "hasFurniture", label: { es: "Mobiliario incluido", en: "Furniture included" }, type: "boolean" },
  ],

  /* ===== NUEVO: AUDITORIOS ===== */
  Auditorios: [
    { name: "capacity", label: { es: "Capacidad (personas)", en: "Capacity (people)" }, type: "number" },
    { name: "stageArea", label: { es: "Área de escenario (m²)", en: "Stage area (m²)" }, type: "number" },
    { name: "hasSoundSystem", label: { es: "Sistema de sonido", en: "Sound system" }, type: "boolean" },
    { name: "hasLighting", label: { es: "Iluminación escénica", en: "Stage lighting" }, type: "boolean" },
    { name: "hasAirConditioning", label: { es: "Aire acondicionado", en: "Air conditioning" }, type: "boolean" },
    { name: "hasParking", label: { es: "Estacionamiento", en: "Parking" }, type: "boolean" },
  ],

  /* ===== NUEVO: LOCACIONES ===== */
  Locaciones: [
    { name: "totalArea", label: { es: "Superficie total (m²)", en: "Total area (m²)" }, type: "number" },
    { name: "allowedUses", label: { es: "Usos permitidos (filmación, fotografía, eventos...)", en: "Allowed uses (filming, photography, events...)" }, type: "text" },
    { name: "hasParking", label: { es: "Estacionamiento", en: "Parking" }, type: "boolean" },
    { name: "hasPowerAccess", label: { es: "Acceso a energía eléctrica", en: "Power access" }, type: "boolean" },
    { name: "hasWaterAccess", label: { es: "Acceso a agua", en: "Water access" }, type: "boolean" },
    { name: "notes", label: { es: "Notas adicionales", en: "Additional notes" }, type: "text" },
  ],

  "Aportación venta/renta": [
    { name: "bullets", label: { es: "Notas de aportación (líneas)", en: "Contribution notes (lines)" }, type: "text" },
  ],

  Otros: [{ name: "bullets", label: { es: "Bullets (uno por línea)", en: "Bullets (one per line)" }, type: "text" }],
};

const VENTA_RENTA_CATS = [
  { id: "Departamento", label: { es: "Departamento", en: "Apartment" } },
  { id: "Casa", label: { es: "Casa", en: "House" } },
  { id: "Casa en condominio", label: { es: "Casa en condominio", en: "Condominium House" } },
  { id: "Duplex", label: { es: "Duplex", en: "Duplex" } },
  { id: "Terreno/lote", label: { es: "Terreno/lote", en: "Land / Lot" } },
  { id: "Rancho", label: { es: "Rancho", en: "Ranch" } },
  { id: "Edificio", label: { es: "Edificio", en: "Building" } },
  { id: "Oficina", label: { es: "Oficina", en: "Office" } },
  { id: "Oficina comercial", label: { es: "Oficina comercial", en: "Commercial Office" } },
  { id: "Local comercial", label: { es: "Local comercial", en: "Retail / Shop" } },
  { id: "Local en centro comercial", label: { es: "Local en centro comercial", en: "Mall Shop" } },
  { id: "Bodega comercial", label: { es: "Bodega comercial", en: "Warehouse" } },
  { id: "Nave industrial", label: { es: "Nave industrial", en: "Industrial Building" } },
  { id: "Propiedad productiva", label: { es: "Propiedad productiva", en: "Productive Property" } },
  { id: "Escuela", label: { es: "Escuela", en: "School" } },
  { id: "Hotel", label: { es: "Hotel", en: "Hotel" } },
  { id: "Villas/bungalow", label: { es: "Villas/bungalow", en: "Villas / Bungalow" } },
  { id: "Aulas de capacitación", label: { es: "Aulas de capacitación", en: "Training Rooms" } },
  { id: "Auditorios", label: { es: "Auditorios", en: "Auditoriums" } },
  { id: "Locaciones", label: { es: "Locaciones", en: "Locations" } },
  { id: "Aportación venta/renta", label: { es: "Aportación venta/renta", en: "Contribution Buy/Rent" } },

  { id: "Otros", label: { es: "Otros", en: "Other" } },
];

/* ========= UI helpers ========= */
function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex select-none items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500"
      />
      {label}
    </label>
  );
}

function MinSelect({ label, value, onChange, options, suffix = "", anyLabel, minTag, allowHalf = false }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-gray-600">
        {label} {minTag}
      </div>
      <select
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? null : Number(raw));
        }}
      >
        <option value="">{anyLabel}</option>
        {options.map((n, i) =>
          n == null ? null : (
            <option key={i} value={n}>
              {allowHalf && !Number.isInteger(n) ? `${n}${suffix}+` : `${n}${suffix}+`}
            </option>
          )
        )}
      </select>
    </div>
  );
}

function TextContains({ label, value, onChange, placeholder }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-gray-600">{label}</div>
      <input
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

/* ========= Campo dinámico ========= */
function DynFilterField({ cat, def, value, onChange, lang }) {
  const { name, type } = def;
  const label = def.label?.[lang] ?? def.label?.es ?? String(def.label);

  const placeholders = {
    amenities: { es: "Ej. alberca, gym, business center", en: "e.g., pool, gym, business center" },
    landUse: { es: "Ej. mixto, habitacional, industrial", en: "e.g., mixed, residential, industrial" },
    floorNumber: { es: "Ej. PB, 1, 2, Sótano", en: "e.g., GF, 1, 2, Basement" },
    default: { es: "Escribe un texto…", en: "Type a text…" },
  };
  const placeholder = (placeholders[name]?.[lang]) || (placeholders.default[lang]);
  const common = { anyLabel: I18N.any[lang], minTag: I18N.minimumTag[lang] };

  if (type === "boolean") return <Checkbox label={label} checked={!!value} onChange={onChange} />;
  if (type === "text") return <TextContains label={label} value={value ?? ""} onChange={onChange} placeholder={placeholder} />;

  if (["bedrooms", "parking", "units"].includes(name)) {
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_INT} {...common} />;
  }
  if (name === "bathrooms") {
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_HALF} allowHalf {...common} />;
  }
  if (name === "floor") {
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_FLOOR_IDX} {...common} />;
  }
  if (name === "floors") {
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_FLOORS} {...common} />;
  }
  if (name === "rentableArea" || name === "totalArea" || name === "builtArea") {
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_M2_SMALL} suffix=" m²" {...common} />;
  }

  if (cat === "Terreno/lote" && (name === "front" || name === "depth")) {
    const opts = [null, 5, 8, 10, 12, 15, 20, 25];
    return <MinSelect label={label} value={value ?? null} onChange={onChange} options={opts} suffix=" m" {...common} />;
  }

  if (cat === "Oficina" || cat === "Oficina comercial") {
    if (name === "privateOffices" || name === "meetingRooms" || name === "parking") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_INT} {...common} />;
    }
    if (name === "openSpace") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_M2_MED} suffix=" m²" {...common} />;
    }
  }

  if (cat === "Bodega comercial" || cat === "Nave industrial") {
    if (name === "clearHeight") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_HEIGHT} suffix=" m" {...common} />;
    }
    if (name === "loadingDocks") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_DOCKS} {...common} />;
    }
    if (name === "yard") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_M2_MED} suffix=" m²" {...common} />;
    }
    if (name === "power") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_KVA} suffix=" kVA" {...common} />;
    }
  }

  if (cat === "Hotel") {
    if (name === "rooms" || name === "keys") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_INT} {...common} />;
    }
    if (name === "stars") {
      return <MinSelect label={label} value={value ?? null} onChange={onChange} options={[null, 1, 2, 3, 4, 5]} {...common} />;
    }
  }

  return <MinSelect label={label} value={value ?? null} onChange={onChange} options={MIN_INT} {...common} />;
}

/* ========= Hospedaje select ========= */
function HospMinSelect({ label, value, onChange, options, anyLabel, minTag }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-gray-600">{label} {minTag}</div>
      <select
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? null : Number(raw));
        }}
      >
        <option value="">{anyLabel}</option>
        {options.map((n, i) =>
          n == null ? null : (
            <option key={i} value={n}>
              {Number.isInteger(n) ? `${n}+` : `${n}+`}
            </option>
          )
        )}
      </select>
    </div>
  );
}

/* ========= ESCRITORIO (vertical, sin cambios) ========= */
export default function FiltersSidebar({ properties, className = "" }) {
  const { lang } = useLang();
  const { filters, setFilters } = useSearch();

  const op = filters.operation ?? null;
  const cat = filters.category ?? null;

  const dynDefs = useMemo(() => {
    if (op === "Hospedaje") return [];
    return cat && CATEGORY_FIELDS[cat] ? CATEGORY_FIELDS[cat] : [];
  }, [op, cat]);

  const hosp = filters.hosp ?? {};

  return (
    <aside className={["lg:block", className].join(" ")}>
      <div className="pr-1">
        <h2 className="mb-6 text-lg font-bold text-gray-800">{I18N.title[lang]}</h2>

        {/* Operación */}
        <div className="mb-6">
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
            <span className="material-symbols-outlined text-base text-gray-500">store</span>
            {I18N.operation[lang]}
          </label>
          <div className="flex flex-wrap gap-2">
            {I18N.ops.map((o) => {
              const active = op === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      operation: active ? null : o.value,
                      category: (o.value === "Hospedaje") ? null : prev.category,
                      dynamic: {},
                      hosp: {},
                    }))
                  }
                  className={[
                    "rounded-full border px-3 py-2 text-sm font-medium transition",
                    active
                      ? "border-sky-500 bg-sky-50 text-sky-700"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                  ].join(" ")}
                >
                  {o.label[lang]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categoría */}
        {op && op !== "Hospedaje" && (
          <div className="mb-6">
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
              <span className="material-symbols-outlined text-base text-gray-500">category</span>
              {I18N.category[lang]}
            </label>
            <div className="flex flex-wrap gap-2">
              {VENTA_RENTA_CATS.map((c) => {
                const active = cat === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: active ? null : c.id,
                        dynamic: {},
                      }))
                    }
                    className={[
                      "rounded-full border px-3 py-2 text-sm font-medium transition",
                      active
                        ? "border-sky-500 bg-sky-50 text-sky-700"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                    ].join(" ")}
                  >
                    {c.label[lang]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Hospedaje */}
        {op === "Hospedaje" && (
          <div className="mb-6">
            <label className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
              <span className="material-symbols-outlined text-base text-gray-500">hotel</span>
              {I18N.stayBlock[lang]}
            </label>

            <div className="grid grid-cols-1 gap-3">
              <HospMinSelect label={I18N.stay.guests[lang]} anyLabel={I18N.any[lang]} minTag={I18N.minimumTag[lang]} value={hosp.guests ?? null} onChange={(v) => setFilters((p) => ({ ...p, hosp: { ...(p.hosp ?? {}), guests: v } }))} options={MIN_INT} />
              <HospMinSelect label={I18N.stay.rooms[lang]} anyLabel={I18N.any[lang]} minTag={I18N.minimumTag[lang]} value={hosp.rooms ?? null} onChange={(v) => setFilters((p) => ({ ...p, hosp: { ...(p.hosp ?? {}), rooms: v } }))} options={MIN_INT} />
              <HospMinSelect label={I18N.stay.beds[lang]} anyLabel={I18N.any[lang]} minTag={I18N.minimumTag[lang]} value={hosp.beds ?? null} onChange={(v) => setFilters((p) => ({ ...p, hosp: { ...(p.hosp ?? {}), beds: v } }))} options={MIN_INT} />
              <HospMinSelect label={I18N.stay.bathrooms[lang]} anyLabel={I18N.any[lang]} minTag={I18N.minimumTag[lang]} value={hosp.bathrooms ?? null} onChange={(v) => setFilters((p) => ({ ...p, hosp: { ...(p.hosp ?? {}), bathrooms: v } }))} options={MIN_HALF} />
            </div>
          </div>
        )}

        {/* Venta/Renta: características por categoría */}
        {op && op !== "Hospedaje" && cat && (CATEGORY_FIELDS[cat]?.length > 0) && (
          <div className="mb-2">
            <label className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
              <span className="material-symbols-outlined text-base text-gray-500">tune</span>
              {`${(VENTA_RENTA_CATS.find((c) => c.id === cat)?.label?.[lang] || cat)} — ${I18N.minimumTag[lang]}`}
            </label>
            <div className="grid grid-cols-1 gap-3">
              {CATEGORY_FIELDS[cat].map((d) => {
                const val = (filters.dynamic ?? {})[d.name];
                return (
                  <DynFilterField
                    key={d.name}
                    cat={cat}
                    def={d}
                    value={val}
                    onChange={(v) =>
                      setFilters((prev) => ({
                        ...prev,
                        dynamic: { ...(prev.dynamic ?? {}), [d.name]: v },
                      }))
                    }
                    lang={lang}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/* ========= MÓVIL: solo Operación + Categoría + Limpiar ========= */
export function FiltersMobileBar({ className = "" }) {
  const { lang } = useLang();
  const { filters, setFilters, setTipo, setQ } = useSearch(); // ⬅️ usar setTipo/setQ del contexto
  const navigate = useNavigate();
  const location = useLocation();

  const op = filters.operation ?? null;
  const cat = filters.category ?? null;

  const clearAll = () => {
    // 1) Limpia URL (borra TODOS los query params)
    navigate({ pathname: location.pathname, search: "" }, { replace: true });
    // 2) Limpia estados globales derivados de la URL
    setQ?.("");
    setTipo?.(null);
    // 3) Limpia filtros completos
    setFilters({
      types: [],
      priceMin: null,
      priceMax: null,
      bedrooms: null,
      bathrooms: null,
      year: null,
      operation: null,
      category: null,
      dynamic: {},
      hosp: {},
    });
  };

  return (
    <div className={["w-full lg:hidden border-b border-brand-fog bg-white", className].join(" ")}>
      <div className="w-full px-3 py-3 space-y-3">
        {/* Encabezado + limpiar */}
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-gray-700">{I18N.title[lang]}</div>
          <button
            onClick={clearAll}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2"
          >
            {I18N.clear[lang]}
          </button>
        </div>

        {/* Operación */}
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
            <span className="material-symbols-outlined text-base text-gray-500">store</span>
            {I18N.operation[lang]}
          </div>
          <div className="flex flex-wrap gap-2">
            {I18N.ops.map((o) => {
              const active = op === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      operation: active ? null : o.value,
                      category: (o.value === "Hospedaje") ? null : prev.category,
                      dynamic: {},
                      hosp: {},
                    }))
                  }
                  className={[
                    "whitespace-nowrap rounded-full border px-3 py-2 text-sm font-medium transition",
                    active
                      ? "border-sky-500 bg-sky-50 text-sky-700"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                  ].join(" ")}
                >
                  {o.label[lang]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categoría (solo cuando op es Venta/Renta) */}
        {op && op !== "Hospedaje" && (
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
              <span className="material-symbols-outlined text-base text-gray-500">category</span>
              {I18N.category[lang]}
            </div>
            <div className="flex flex-wrap gap-2">
              {VENTA_RENTA_CATS.map((c) => {
                const active = cat === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: active ? null : c.id,
                        dynamic: {}, // limpiar características al cambiar
                      }))
                    }
                    className={[
                      "whitespace-nowrap rounded-full border px-3 py-2 text-sm font-medium transition",
                      active
                        ? "border-sky-500 bg-sky-50 text-sky-700"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                    ].join(" ")}
                  >
                    {c.label[lang]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* En móvil NO mostramos características ni mínimos de hospedaje */}
      </div>
    </div>
  );
}