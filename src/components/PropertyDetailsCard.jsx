// src/components/PropertyDetailsCard.jsx
import React, { useMemo } from "react";
import { useLang } from "../context/LangContext.jsx";
import PropertyPdfButton from "./pdf/PropertyPdfButton.jsx";
import logoUrl from "../assets/Logotipo-Horizontal-Azul.png?url";

/* ========= i18n helpers ========= */
const useT = () => {
  const { lang } = useLang();
  const t = (es, en) => (lang === "en" ? en : es);
  return { t, lang };
};

/** --- Definición base de campos por categoría (Venta/Renta) --- */
const getCategoryFields = (t) => ({
  Departamento: [
    { name: "bedrooms", label: t("Recámaras", "Bedrooms"), type: "number", icon: "bed" },
    { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "bathtub" },
    { name: "parking", label: t("Estacionamientos", "Parking"), type: "number", icon: "local_parking" },
    { name: "floor", label: t("Piso (nivel)", "Floor"), type: "number", icon: "layers" },
    { name: "hasElevator", label: t("Elevador", "Elevator"), type: "boolean", icon: "elevator" },
    { name: "amenities", label: t("Amenidades", "Amenities"), type: "text", icon: "workspace_premium" },
  ],
  Casa: [
    { name: "bedrooms", label: t("Recámaras", "Bedrooms"), type: "number", icon: "bed" },
    { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "shower" },
    { name: "parking", label: t("Estacionamientos", "Parking"), type: "number", icon: "local_parking" },
    { name: "floors", label: t("Niveles/Pisos", "Floors"), type: "number", icon: "layers" },
    { name: "hasPatio", label: t("Patio", "Patio"), type: "boolean", icon: "yard" },
    { name: "hasGarden", label: t("Jardín", "Garden"), type: "boolean", icon: "park" },
  ],
  "Casa en condominio": [
    { name: "bedrooms", label: t("Recámaras", "Bedrooms"), type: "number", icon: "bed" },
    { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "shower" },
    { name: "parking", label: t("Estacionamientos", "Parking"), type: "number", icon: "local_parking" },
    { name: "floors", label: t("Niveles/Pisos", "Floors"), type: "number", icon: "layers" },
    { name: "hasPatio", label: t("Patio", "Patio"), type: "boolean", icon: "yard" },
    { name: "hasGarden", label: t("Jardín", "Garden"), type: "boolean", icon: "park" },
    { name: "amenities", label: t("Amenidades", "Amenities"), type: "text", icon: "star" },
  ],
  Duplex: [
    { name: "bedrooms", label: t("Recámaras", "Bedrooms"), type: "number", icon: "bed" },
    { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "shower" },
    { name: "parking", label: t("Estacionamientos", "Parking"), type: "number", icon: "local_parking" },
    { name: "floor", label: t("Piso (nivel)", "Floor"), type: "number", icon: "layers" },
    { name: "hasElevator", label: t("Elevador", "Elevator"), type: "boolean", icon: "elevator" },
  ],
  "Terreno/lote": [
    { name: "front", label: t("Frente", "Frontage"), type: "number", step: "0.01", unit: "m", icon: "straighten" },
    { name: "depth", label: t("Fondo", "Depth"), type: "number", step: "0.01", unit: "m", icon: "straighten" },
    { name: "landUse", label: t("Uso de suelo", "Land use"), type: "text", icon: "gavel" },
    { name: "corner", label: t("Esquina", "Corner lot"), type: "boolean", icon: "crop_16_9" },
  ],
  Rancho: [
    { name: "totalArea", label: t("Superficie total", "Total area"), type: "number", step: "0.01", unit: "m²", icon: "aspect_ratio" },
    { name: "builtArea", label: t("Área construida", "Built area"), type: "number", step: "0.01", unit: "m²", icon: "home" },
    { name: "hasStables", label: t("Caballerizas", "Stables"), type: "boolean", icon: "agriculture" },
    { name: "hasWaterAccess", label: t("Acceso a agua", "Water access"), type: "boolean", icon: "water_drop" },
  ],
  Oficina: [
    { name: "privateOffices", label: t("Privados", "Private offices"), type: "number", icon: "meeting_room" },
    { name: "openSpace", label: t("Área abierta", "Open space"), type: "number", unit: "m²", icon: "aspect_ratio" },
    { name: "meetingRooms", label: t("Salas de juntas", "Meeting rooms"), type: "number", icon: "groups" },
    { name: "parking", label: t("Cajones", "Parking spots"), type: "number", icon: "local_parking" },
    { name: "hasElevator", label: t("Elevador", "Elevator"), type: "boolean", icon: "elevator" },
  ],
  "Oficina comercial": [
    { name: "privateOffices", label: t("Privados", "Private offices"), type: "number", icon: "meeting_room" },
    { name: "openSpace", label: t("Área abierta", "Open space"), type: "number", unit: "m²", icon: "aspect_ratio" },
    { name: "meetingRooms", label: t("Salas de juntas", "Meeting rooms"), type: "number", icon: "groups" },
    { name: "parking", label: t("Cajones", "Parking spots"), type: "number", icon: "local_parking" },
    { name: "hasElevator", label: t("Elevador", "Elevator"), type: "boolean", icon: "elevator" },
  ],
  Edificio: [
    { name: "floors", label: t("Niveles/Pisos", "Floors"), type: "number", icon: "layers" },
    { name: "rentableArea", label: t("Superficie rentable", "Rentable area"), type: "number", unit: "m²", icon: "square_foot" },
    { name: "parking", label: t("Cajones totales", "Total parking"), type: "number", icon: "local_parking" },
    { name: "hasElevator", label: t("Elevadores", "Elevators"), type: "boolean", icon: "elevator" },
  ],
  "Bodega comercial": [
    { name: "clearHeight", label: t("Altura libre", "Clear height"), type: "number", step: "0.1", unit: "m", icon: "height" },
    { name: "loadingDocks", label: t("Andenes de carga", "Loading docks"), type: "number", icon: "warehouse" },
    { name: "ramp", label: t("Rampa de acceso", "Ramp access"), type: "boolean", icon: "ramp_left" },
    { name: "yard", label: t("Patio de maniobras", "Yard"), type: "number", unit: "m²", icon: "forklift" },
    { name: "power", label: t("Capacidad eléctrica", "Electrical capacity"), type: "number", unit: "kVA", icon: "bolt" },
  ],
  Hotel: [
    { name: "rooms", label: t("Habitaciones", "Rooms"), type: "number", icon: "meeting_room" },
    { name: "keys", label: t("Llaves (keys)", "Keys"), type: "number", icon: "vpn_key" },
    { name: "stars", label: t("Categoría", "Stars"), type: "number", min: 1, max: 5, icon: "grade" },
    { name: "hasRestaurant", label: t("Restaurante", "Restaurant"), type: "boolean", icon: "restaurant" },
    { name: "hasPool", label: t("Alberca", "Pool"), type: "boolean", icon: "pool" },
  ],
  "Villas/bungalow": [
    { name: "bedrooms", label: t("Recámaras", "Bedrooms"), type: "number", icon: "bed" },
    { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "shower" },
    { name: "units", label: t("Unidades", "Units"), type: "number", icon: "holiday_village" },
    { name: "hasPool", label: t("Alberca compartida", "Shared pool"), type: "boolean", icon: "pool" },
  ],
  "Nave industrial": [
    { name: "clearHeight", label: t("Altura libre", "Clear height"), type: "number", step: "0.1", unit: "m", icon: "height" },
    { name: "loadingDocks", label: t("Andenes de carga", "Loading docks"), type: "number", icon: "warehouse" },
    { name: "ramp", label: t("Rampa de acceso", "Ramp access"), type: "boolean", icon: "ramp_left" },
    { name: "yard", label: t("Patio de maniobras", "Yard"), type: "number", unit: "m²", icon: "forklift" },
    { name: "power", label: t("Capacidad eléctrica", "Electrical capacity"), type: "number", unit: "kVA", icon: "bolt" },
  ],
  "Propiedad productiva": [
    { name: "bulletPoints", label: t("Cualidades productivas", "Productive features"), type: "bullets", icon: "precision_manufacturing" },
  ],
  Escuela: [
    { name: "capacity", label: t("Capacidad (alumnos)", "Capacity (students)"), type: "number", icon: "groups" },
    { name: "classrooms", label: t("Aulas/Salones", "Classrooms"), type: "number", icon: "meeting_room" },
    { name: "parking", label: t("Estacionamientos", "Parking spots"), type: "number", icon: "local_parking" },
    { name: "hasPlayground", label: t("Patio/Área cívica", "Playground / Civic area"), type: "boolean", icon: "sports_soccer" },
    { name: "hasCafeteria", label: t("Cafetería", "Cafeteria"), type: "boolean", icon: "restaurant" },
  ],

  /* ===== NUEVO: AULAS DE CAPACITACIÓN ===== */
  "Aulas de capacitación": [
    { name: "capacity", label: t("Capacidad (personas)", "Capacity (people)"), type: "number", icon: "groups" },
    { name: "area", label: t("Superficie (m²)", "Area (m²)"), type: "number", unit: "m²", icon: "square_foot" },
    { name: "hasProjector", label: t("Proyector", "Projector"), type: "boolean", icon: "videocam" },
    { name: "hasSoundSystem", label: t("Sistema de sonido", "Sound system"), type: "boolean", icon: "speaker" },
    { name: "hasAirConditioning", label: t("Aire acondicionado", "Air conditioning"), type: "boolean", icon: "ac_unit" },
    { name: "hasFurniture", label: t("Mobiliario incluido", "Furniture included"), type: "boolean", icon: "chair_alt" },
  ],

  /* ===== NUEVO: AUDITORIOS ===== */
  Auditorios: [
    { name: "capacity", label: t("Capacidad (personas)", "Capacity (people)"), type: "number", icon: "groups" },
    { name: "stageArea", label: t("Área de escenario (m²)", "Stage area (m²)"), type: "number", unit: "m²", icon: "theaters" },
    { name: "hasSoundSystem", label: t("Sistema de sonido", "Sound system"), type: "boolean", icon: "speaker" },
    { name: "hasLighting", label: t("Iluminación escénica", "Stage lighting"), type: "boolean", icon: "highlight" },
    { name: "hasAirConditioning", label: t("Aire acondicionado", "Air conditioning"), type: "boolean", icon: "ac_unit" },
    { name: "hasParking", label: t("Estacionamiento", "Parking"), type: "boolean", icon: "local_parking" },
  ],

  /* ===== NUEVO: LOCACIONES ===== */
  Locaciones: [
    { name: "totalArea", label: t("Superficie total (m²)", "Total area (m²)"), type: "number", unit: "m²", icon: "photo_camera" },
    { name: "allowedUses", label: t("Usos permitidos", "Allowed uses"), type: "text", icon: "gavel" },
    { name: "hasParking", label: t("Estacionamiento", "Parking"), type: "boolean", icon: "local_parking" },
    { name: "hasPowerAccess", label: t("Acceso a energía eléctrica", "Power access"), type: "boolean", icon: "bolt" },
    { name: "hasWaterAccess", label: t("Acceso a agua", "Water access"), type: "boolean", icon: "water_drop" },
    { name: "notes", label: t("Notas adicionales", "Additional notes"), type: "textarea", icon: "description" },
  ],

  /* ===== NUEVO: APORTACIÓN VENTA/RENTA ===== */
  "Aportación venta/renta": [
    { name: "bulletPoints", label: t("Notas de aportación", "Contribution notes"), type: "bullets", icon: "handshake" },
  ],

  Otros: [
    { name: "bulletPoints", label: t("Puntos destacados", "Highlights"), type: "bullets", icon: "format_list_bulleted" },
    { name: "notes", label: t("Notas técnicas", "Technical notes"), type: "textarea", icon: "description" },
  ],
});


const getHospFields = (t) => ([
  { name: "guests", label: t("Huéspedes", "Guests"), type: "number", icon: "groups" },
  { name: "rooms", label: t("Habitaciones", "Bedrooms"), type: "number", icon: "meeting_room" },
  { name: "beds", label: t("Camas", "Beds"), type: "number", icon: "single_bed" },
  { name: "bathrooms", label: t("Baños", "Bathrooms"), type: "number", step: "0.5", icon: "bathtub" },
]);

function normalizeAmenities(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean).map((s) => String(s).trim()).filter(Boolean);
  return String(val).split(",").map((s) => s.trim()).filter(Boolean);
}
function normalizeBullets(dynamic = {}) {
  if (Array.isArray(dynamic.bulletPoints)) return dynamic.bulletPoints.map((s) => String(s).trim()).filter(Boolean);
  if (typeof dynamic.bullets === "string") {
    return dynamic.bullets.split(/\r?\n/).map((s) => s.replace(/^•\s?/, "").trim()).filter(Boolean);
  }
  return [];
}
function Icon({ name }) {
  if (!name) return null;
  return <span className="material-symbols-outlined mr-2 inline-block align-middle text-[18px] text-gray-500">{name}</span>;
}
function CheckYes({ t }) {
  return (
    <span className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
      <span className="material-symbols-outlined text-[16px]">check_circle</span>
      {t("Sí", "Yes")}
    </span>
  );
}
const formatWithUnit = (v, u) => v == null || v === "" ? null : (u ? `${v} ${u}` : String(v));

function renderValue(field, raw, dynamic, { t }) {
  if (raw == null) return null;
  switch (field.type) {
    case "boolean": return raw ? <CheckYes t={t} /> : null;
    case "number":
      if (field.unit) return <span>{formatWithUnit(raw, field.unit)}</span>;
      if (field.name === "stars") {
        const n = Math.max(0, Math.min(5, Number(raw) || 0));
        return <span className="text-amber-500">{"★".repeat(n)}<span className="text-gray-300">{"★".repeat(5 - n)}</span></span>;
      }
      return <span>{String(raw)}</span>;
    case "bullets": {
      const arr = normalizeBullets(dynamic);
      if (!arr.length) return null;
      return <ul className="mt-1 list-disc pl-5 text-gray-900">{arr.map((li, i) => <li key={`${li}-${i}`} className="mb-1">{li}</li>)}</ul>;
    }
    case "textarea":
    case "text":
      if (field.name === "amenities") {
        const chips = normalizeAmenities(raw);
        if (!chips.length) return null;
        return (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {chips.map((c, i) => <span key={`${c}-${i}`} className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">{c}</span>)}
          </div>
        );
      }
      return <span>{String(raw)}</span>;
    default: return <span>{String(raw)}</span>;
  }
}

/** Construye detalles base (incluye metrajes, con soporte de label/rango) */
function buildBaseDetails({
  t, lang,
  operation,
  builtArea, builtAreaLabel,
  area, areaLabel,
  category,
  petFriendly,
}) {
  const isHosp = String(operation || "").toLowerCase() === "hospedaje";
  const fmt = (n) => Number(n).toLocaleString(lang === "en" ? "en-US" : "es-MX");

  const base = {};

  if (!isHosp) {
    // m² construidos
    if (builtAreaLabel && String(builtAreaLabel).trim()) {
      base[t("m² construidos", "Built area")] = String(builtAreaLabel).trim();
    } else if (builtArea != null) {
      base[t("m² construidos", "Built area")] = `${fmt(builtArea)} m²`;
    }

    // Superficie
    if (areaLabel && String(areaLabel).trim()) {
      base[t("Superficie (m²)", "Lot size (m²)")] = String(areaLabel).trim();
    } else if (area != null) {
      base[t("Superficie (m²)", "Lot size (m²)")] = `${fmt(area)} m²`;
    }
  }

  if (category && !isHosp) base[t("Categoría", "Category")] = category;
  if (petFriendly) base["Pet-friendly"] = t("Sí", "Yes");

  return base;
}

/** Normaliza y añade campos base desde `property` o desde props sueltas */
function deriveFromInputs(
  { property, categoryProp, dynamicProp, baseDetailsProp, extras },
  t, lang
) {
  // Datos raíz
  const cat = property?.category ?? categoryProp ?? "Otros";
  const op = property?.operation ?? extras?.operation ?? null;
  const dynamicIn = property?.dynamic ?? dynamicProp ?? {};
  const petFriendly = property?.petFriendly ?? extras?.petFriendly ?? false;

  // Metrajes
  const builtArea = property?.builtArea ?? extras?.builtArea ?? null;
  const builtAreaLabel = property?.builtAreaLabel ?? extras?.builtAreaLabel ?? "";
  const area = property?.area ?? extras?.area ?? null;
  const areaLabel = property?.areaLabel ?? extras?.areaLabel ?? "";

  // Normaliza alias de elevador
  const hasElevatorRoot = property?.hasElevator ?? property?.elevator;
  const dynamic = { ...dynamicIn };
  if (dynamic.hasElevator == null) {
    const alias = dynamic.elevator ?? hasElevatorRoot;
    if (alias != null) dynamic.hasElevator = Boolean(alias);
  }

  // Base details
  const baseCalc = buildBaseDetails({
    t, lang, operation: op,
    builtArea, builtAreaLabel, area, areaLabel,
    category: cat, petFriendly,
  });

  const baseMerged = { ...(baseDetailsProp || {}), ...baseCalc };

  return { category: cat, dynamic, baseDetails: baseMerged, operation: op };
}

export default function PropertyDetailsCard({
  property = null,
  category: categoryProp = "Otros",
  dynamic: dynamicProp = {},
  baseDetails: baseDetailsProp = {},
  title,
  propertyId: propertyIdProp,
  docPath,
  /* 👇 Props opcionales para asegurar metraje visible */
  builtArea = null,
  builtAreaLabel = "",
  area = null,
  areaLabel = "",
  operation = null,
  petFriendly = false,
}) {
  const { t, lang } = useT();

  const derived = useMemo(
    () =>
      deriveFromInputs(
        {
          property,
          categoryProp,
          dynamicProp,
          baseDetailsProp,
          extras: { builtArea, builtAreaLabel, area, areaLabel, operation, petFriendly },
        },
        t,
        lang
      ),
    [
      property,
      categoryProp,
      dynamicProp,
      baseDetailsProp,
      builtArea,
      builtAreaLabel,
      area,
      areaLabel,
      operation,
      petFriendly,
      t,
      lang,
    ]
  );

  const op = derived.operation ?? null;
  const category = derived.category ?? "Otros";
  const dynamic = derived.dynamic ?? {};
  const baseDetails = derived.baseDetails ?? {};

  const hasHospBucket = !!(dynamic && dynamic.hospedaje);
  const isHosp = hasHospBucket || String(op || "").toLowerCase() === "hospedaje";

  const hospBucket = hasHospBucket ? dynamic.hospedaje : (dynamic || {});
  const hosp = {
    title: hospBucket.title ?? null,
    guests: hospBucket.guests ?? null,
    rooms: hospBucket.rooms ?? null,
    beds: hospBucket.beds ?? null,
    bathrooms: hospBucket.bathrooms ?? null,
  };

  const CATEGORY_FIELDS = useMemo(() => getCategoryFields(t), [t]);
  const HOSPEDAJE_FIELDS = useMemo(() => getHospFields(t), [t]);
  const fields = isHosp ? HOSPEDAJE_FIELDS : (CATEGORY_FIELDS[category] || CATEGORY_FIELDS.Otros);

  const categoryRows = useMemo(() => {
    const rows = [];
    for (const f of fields) {
      const raw = isHosp ? hosp[f.name] : dynamic?.[f.name];
      const content = f.type === "bullets"
        ? renderValue(f, true, dynamic, { t })
        : renderValue(f, raw, isHosp ? hosp : dynamic, { t });
      if (content == null || content === "") continue;
      if (!isHosp && f.name === "notes" && normalizeBullets(dynamic).length) continue;
      rows.push({ label: f.label, icon: f.icon, content });
    }
    return rows;
  }, [fields, dynamic, hosp, isHosp, t]);

  const baseRows = useMemo(() => (
    Object.entries(baseDetails || {})
      .filter(([, v]) => v != null && v !== "")
      .map(([k, v]) => ({ label: k, icon: "info", content: <span>{String(v)}</span> }))
  ), [baseDetails]);

  const rows = [...categoryRows, ...baseRows];
  const titleText = title ?? t("Detalles de la propiedad", "Property details");

  const effectiveId = property?.id ?? propertyIdProp ?? null;

  return (
    <section className="rounded-xl bg-white p-6 shadow-lg">
      <h2 className="text-2xl font-heading font-bold tracking-tight text-gray-900">{titleText}</h2>

      {rows.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          {rows.map((row, idx) => (
            <div key={`${row.label}-${idx}`} className="border-t border-gray-200 pt-4">
              <p className="mb-1 flex items-center text-sm font-medium text-gray-500">
                {row.icon && <Icon name={row.icon} />}
                <span>{row.label}</span>
              </p>
              <div className="text-lg font-sans font-extrabold text-gray-900">{row.content}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm font-sans text-gray-600">
          {t("Sin detalles adicionales.", "No additional details.")}
        </p>
      )}

      {/* Botón PDF: visible en todas las operaciones (incluye hospedaje) */}
      <div className="mt-8 border-t pt-4">
        <PropertyPdfButton
          propertyId={effectiveId}
          property={effectiveId ? undefined : property}
          docPath={docPath}
          lang={lang}
          brand={{ name: "Propiedades", url: "ety-properties.com", logo: logoUrl }}
          filename={`ficha-${(effectiveId || "prop")}.pdf`}
          className="bg-white"
        >
          {lang === "en" ? "View brochure (PDF)" : "Ver ficha"}
        </PropertyPdfButton>
      </div>
    </section>
  );
}