// src/components/PropertyFormCore.jsx
import React, { useMemo } from "react";

/* ========================= CAMPOS DINÁMICOS POR CATEGORÍA ========================= */
export const CATEGORY_FIELDS = {
  Departamento: [
    { name: "bedrooms", label: "Recámaras", type: "number", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", step: "0.5", min: 0 },
    { name: "parking", label: "Estacionamientos", type: "number", min: 0 },
    { name: "floor", label: "Piso (nivel)", type: "number", min: 0 },
    { name: "hasElevator", label: "Elevador", type: "boolean" },
    { name: "amenities", label: "Amenidades (separadas por coma)", type: "text" },
  ],
  Casa: [
    { name: "bedrooms", label: "Recámaras", type: "number", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", step: "0.5", min: 0 },
    { name: "parking", label: "Estacionamientos", type: "number", min: 0 },
    { name: "floors", label: "Niveles/Pisos", type: "number", min: 1 },
    { name: "hasPatio", label: "Patio", type: "boolean" },
    { name: "hasGarden", label: "Jardín", type: "boolean" },
  ],
  "Casa en condominio": [
    { name: "bedrooms", label: "Recámaras", type: "number", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", step: "0.5", min: 0 },
    { name: "parking", label: "Estacionamientos", type: "number", min: 0 },
    { name: "floors", label: "Niveles/Pisos", type: "number", min: 1 },
    { name: "hasPatio", label: "Patio", type: "boolean" },
    { name: "hasGarden", label: "Jardín", type: "boolean" },
    { name: "amenities", label: "Amenidades del condominio", type: "text" },
  ],
  Duplex: [
    { name: "bedrooms", label: "Recámaras", type: "number", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", step: "0.5", min: 0 },
    { name: "parking", label: "Estacionamientos", type: "number", min: 0 },
    { name: "floor", label: "Piso (nivel)", type: "number", min: 0 },
    { name: "hasElevator", label: "Elevador", type: "boolean" },
  ],
  "Terreno/lote": [
    { name: "front", label: "Frente (m)", type: "number", step: "0.01", min: 0 },
    { name: "depth", label: "Fondo (m)", type: "number", step: "0.01", min: 0 },
    { name: "landUse", label: "Uso de suelo", type: "text" },
    { name: "corner", label: "Esquina", type: "boolean" },
  ],
  Rancho: [
    { name: "totalArea", label: "Superficie total (m²)", type: "number", step: "0.01", min: 0 },
    { name: "builtArea", label: "Área construida (m²)", type: "number", step: "0.01", min: 0 },
    { name: "hasStables", label: "Caballerizas", type: "boolean" },
    { name: "hasWaterAccess", label: "Acceso a agua", type: "boolean" },
  ],
  Oficina: [
    { name: "privateOffices", label: "Privados", type: "number", min: 0 },
    { name: "openSpace", label: "Área abierta (m²)", type: "number", min: 0 },
    { name: "meetingRooms", label: "Salas de juntas", type: "number", min: 0 },
    { name: "parking", label: "Cajones", type: "number", min: 0 },
    { name: "hasElevator", label: "Elevador", type: "boolean" },
  ],
  "Oficina comercial": [
    { name: "privateOffices", label: "Privados", type: "number", min: 0 },
    { name: "openSpace", label: "Área abierta (m²)", type: "number", min: 0 },
    { name: "meetingRooms", label: "Salas de juntas", type: "number", min: 0 },
    { name: "parking", label: "Cajones", type: "number", min: 0 },
    { name: "hasElevator", label: "Elevador", type: "boolean" },
  ],
  Edificio: [
    { name: "floors", label: "Niveles/Pisos", type: "number", min: 1 },
    { name: "rentableArea", label: "Superficie rentable (m²)", type: "number", step: "0.01", min: 0 },
    { name: "parking", label: "Cajones totales", type: "number", min: 0 },
    { name: "hasElevator", label: "Elevadores", type: "boolean" },
  ],
  "Bodega comercial": [
    { name: "clearHeight", label: "Altura libre (m)", type: "number", step: "0.1", min: 0 },
    { name: "loadingDocks", label: "Andenes de carga", type: "number", min: 0 },
    { name: "ramp", label: "Rampa de acceso", type: "boolean" },
    { name: "yard", label: "Patio de maniobras (m²)", type: "number", min: 0 },
    { name: "power", label: "Capacidad eléctrica (kVA)", type: "number", min: 0 },
  ],
  Hotel: [
    { name: "rooms", label: "Habitaciones", type: "number", min: 0 },
    { name: "keys", label: "Llaves (keys)", type: "number", min: 0 },
    { name: "stars", label: "Categoría (estrellas)", type: "number", min: 1, max: 5 },
    { name: "hasRestaurant", label: "Restaurante", type: "boolean" },
    { name: "hasPool", label: "Alberca", type: "boolean" },
  ],
  "Villas/bungalow": [
    { name: "bedrooms", label: "Recámaras (por unidad)", type: "number", min: 0 },
    { name: "bathrooms", label: "Baños (por unidad)", type: "number", step: "0.5", min: 0 },
    { name: "units", label: "Número de unidades", type: "number", min: 0 },
    { name: "hasPool", label: "Alberca compartida", type: "boolean" },
  ],
  /* ===== NUEVO: LOCAL (comercial) ===== */
  "Local comercial": [
    { name: "rentableArea", label: "Superficie rentable (m²)", type: "number", step: "0.01", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", min: 0 },
    { name: "floorNumber", label: "Nivel (PB, 1, 2, Sótano)", type: "text" },
    { name: "hasStorage", label: "Bodega/almacén", type: "boolean" },
  ],
  "Local en centro comercial": [
    { name: "rentableArea", label: "Superficie rentable (m²)", type: "number", step: "0.01", min: 0 },
    { name: "bathrooms", label: "Baños", type: "number", min: 0 },
    { name: "floorNumber", label: "Nivel (PB, 1, 2, Sótano)", type: "text" },
    { name: "hasStorage", label: "Bodega/almacén", type: "boolean" },
  ],
  "Nave industrial": [
    { name: "clearHeight", label: "Altura libre (m)", type: "number", step: "0.1", min: 0 },
    { name: "loadingDocks", label: "Andenes de carga", type: "number", min: 0 },
    { name: "ramp", label: "Rampa de acceso", type: "boolean" },
    { name: "yard", label: "Patio de maniobras (m²)", type: "number", min: 0 },
    { name: "power", label: "Capacidad eléctrica (kVA)", type: "number", min: 0 },
  ],
  "Propiedad productiva": [
    { name: "bullets", label: "Cualidades productivas (uno por línea)", type: "textarea" },
  ],
  Escuela: [
    { name: "capacity", label: "Capacidad (alumnos)", type: "number", min: 0 },
    { name: "classrooms", label: "Aulas/Salones", type: "number", min: 0 },
    { name: "parking", label: "Estacionamientos", type: "number", min: 0 },
    { name: "hasPlayground", label: "Patio / Área cívica", type: "boolean" },
    { name: "hasCafeteria", label: "Cafetería", type: "boolean" },
  ],
  /* ===== NUEVO: AULAS DE CAPACITACIÓN ===== */
  "Aulas de capacitación": [
    { name: "capacity", label: "Capacidad (personas)", type: "number", min: 0 },
    { name: "area", label: "Superficie (m²)", type: "number", step: "0.01", min: 0 },
    { name: "hasProjector", label: "Proyector", type: "boolean" },
    { name: "hasSoundSystem", label: "Sistema de sonido", type: "boolean" },
    { name: "hasAirConditioning", label: "Aire acondicionado", type: "boolean" },
    { name: "hasFurniture", label: "Mobiliario incluido", type: "boolean" },
  ],

  /* ===== NUEVO: AUDITORIOS ===== */
  Auditorios: [
    { name: "capacity", label: "Capacidad (personas)", type: "number", min: 0 },
    { name: "stageArea", label: "Área de escenario (m²)", type: "number", step: "0.01", min: 0 },
    { name: "hasSoundSystem", label: "Sistema de sonido profesional", type: "boolean" },
    { name: "hasLighting", label: "Iluminación escénica", type: "boolean" },
    { name: "hasAirConditioning", label: "Aire acondicionado", type: "boolean" },
    { name: "hasParking", label: "Estacionamiento", type: "boolean" },
  ],

  Locaciones: [
    { name: "totalArea", label: "Superficie total (m²)", type: "number", step: "0.01", min: 0 },
    { name: "allowedUses", label: "Usos permitidos (filmación, fotografía, eventos, etc.)", type: "text" },
    { name: "hasParking", label: "Estacionamiento", type: "boolean" },
    { name: "hasPowerAccess", label: "Acceso a energía eléctrica", type: "boolean" },
    { name: "hasWaterAccess", label: "Acceso a agua", type: "boolean" },
    { name: "notes", label: "Notas adicionales", type: "textarea" },
  ],

  /* ===== NUEVO: APORTACIÓN VENTA/RENTA ===== */
  "Aportación venta/renta": [
    { name: "bullets", label: "Notas o detalles de aportación (uno por línea)", type: "textarea" },
  ],

  Otros: [{ name: "bullets", label: "Bullet points (uno por línea)", type: "textarea" }],
};
export const CATEGORIES = Object.keys(CATEGORY_FIELDS);

/* ========================= INPUTS REUTILIZABLES ========================= */
function formatMoneyInput(str, decimals = 2) {
  let s = (str || "").replace(/[^\d.]/g, "");
  const i = s.indexOf(".");
  if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, "");
  const [int = "", frac = ""] = s.split(".");
  const intClean = int.replace(/^0+(?=\d)/, "");
  const withCommas = (intClean || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fracCut = frac.slice(0, decimals);
  return fracCut ? `${withCommas}.${fracCut}` : withCommas;
}
const moneyToNumber = (s) => (s ? Number(String(s).replace(/,/g, "")) : null);

export function MoneyInput({ label, value, onChangeNumber, placeholder, decimals = 2 }) {
  const formatWithCommas = (n) =>
    Number(n).toLocaleString("es-MX", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  const [focused, setFocused] = React.useState(false);
  const [text, setText] = React.useState(
    value == null ? "" : formatWithCommas(value)
  );

  React.useEffect(() => {
    if (focused) return;
    setText(value == null ? "" : formatWithCommas(value));
  }, [value, focused, decimals]);

  const sanitize = (s) => {
    let out = (s || "").replace(/[^\d.]/g, "");
    const firstDot = out.indexOf(".");
    if (firstDot !== -1) out = out.slice(0, firstDot + 1) + out.slice(firstDot + 1).replace(/\./g, "");
    return out;
  };

  const handleChange = (e) => {
    const raw = sanitize(e.target.value);
    setText(raw);
    const num = parseFloat(raw);
    if (!raw || raw === "." || !Number.isFinite(num)) onChangeNumber?.(null);
    else onChangeNumber?.(num);
  };

  const handleFocus = () => {
    setFocused(true);
    setText((t) => t.replace(/[^\d.]/g, ""));
  };

  const handleBlur = () => {
    setFocused(false);
    if (value == null || !Number.isFinite(Number(value))) setText("");
    else setText(formatWithCommas(value));
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#0f172a]">{label}</label>
      <input
        type="text"
        inputMode="decimal"
        className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
        value={text}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
      />
    </div>
  );
}

/* ===== Campo de metraje con soporte de RANGO (dos valores) o NÚMERO único ===== */
function SizeRangeField({
  label,
  numberValue,
  minValue,
  maxValue,
  labelValue,
  onChangeNumber,
  onChangeMin,
  onChangeMax,
  onChangeLabel,
  placeholderNumber = "Ej. 180",
  placeholderMin = "Mín. (p. ej. 150)",
  placeholderMax = "Máx. (p. ej. 220)",
}) {
  const base = "w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40";

  const fmt = (n) => Number(n).toLocaleString("es-MX");
  const buildLabel = (min, max) => {
    if (min == null && max == null) return "";
    if (min != null && max != null) return `${fmt(min)} a ${fmt(max)} m²`;
    if (min != null) return `${fmt(min)} m²`;
    if (max != null) return `${fmt(max)} m²`;
    return "";
  };

  const [useRange, setUseRange] = React.useState(
    (minValue != null || maxValue != null) ||
    (labelValue && String(labelValue).includes(" a "))
  );

  React.useEffect(() => {
    const nextUseRange =
      (minValue != null || maxValue != null) ||
      (labelValue && String(labelValue).includes(" a "));
    setUseRange(nextUseRange);
  }, [minValue, maxValue, labelValue]);

  const toggle = (checked) => {
    setUseRange(checked);
    if (checked) {
      if (numberValue != null) onChangeNumber(null);
      onChangeLabel(buildLabel(minValue, maxValue));
    } else {
      onChangeMin(null);
      onChangeMax(null);
      onChangeLabel("");
    }
  };

  const handleMin = (v) => {
    const val = v === "" ? null : Number(v);
    onChangeMin(val);
    onChangeLabel(buildLabel(val, maxValue));
  };
  const handleMax = (v) => {
    const val = v === "" ? null : Number(v);
    onChangeMax(val);
    onChangeLabel(buildLabel(minValue, val));
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="block text-sm font-semibold text-[#0f172a]">{label}</label>
        <label className="flex items-center gap-2 text-xs text-[#334155] select-none">
          <input
            type="checkbox"
            checked={useRange}
            onChange={(e) => toggle(e.target.checked)}
            className="h-4 w-4 rounded border-brand-fog text-brand-primary focus:ring-brand-primary/40"
          />
          Usar rango
        </label>
      </div>

      {useRange ? (
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            className={base}
            value={minValue ?? ""}
            onChange={(e) => handleMin(e.target.value)}
            placeholder={placeholderMin}
            autoComplete="off"
          />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            className={base}
            value={maxValue ?? ""}
            onChange={(e) => handleMax(e.target.value)}
            placeholder={placeholderMax}
            autoComplete="off"
          />
          <div className="col-span-2 text-xs text-[#64748B]">
            {buildLabel(minValue, maxValue) || "Ingresa mínimo y/o máximo"}
          </div>
        </div>
      ) : (
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          className={base}
          value={numberValue ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "") onChangeNumber(null);
            else onChangeNumber(Number(v));
          }}
          placeholder={placeholderNumber}
          autoComplete="off"
        />
      )}
    </div>
  );
}

export function DynField({ def, value, onChange }) {
  const base = "w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40";
  const commonInputProps =
    def.type === "number"
      ? { inputMode: "decimal", autoComplete: "off" }
      : { autoComplete: "off" };

  return (
    <div>
      {def.type === "boolean" ? (
        <label className="inline-flex items-center gap-2 text-sm text-[#0f172a]">
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-brand-fog text-brand-primary focus:ring-brand-primary/40"
          />
          {def.label}
        </label>
      ) : def.type === "textarea" ? (
        <>
          <label className="mb-2 block text-sm font-semibold text-[#0f172a]">{def.label}</label>
          <textarea
            className={base}
            rows={4}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={def.name === "bullets" ? "• Wi-Fi\n• Estacionamiento\n• Facturable\n..." : ""}
            autoComplete="off"
          />
        </>
      ) : (
        <>
          <label className="mb-2 block text-sm font-semibold text-[#0f172a]">{def.label}</label>
          <input
            className={base}
            type={def.type || "text"}
            step={def.step}
            min={def.min}
            max={def.max}
            value={value ?? ""}
            onChange={(e) => onChange(def.type === "number" ? Number(e.target.value) : e.target.value)}
            {...commonInputProps}
          />
        </>
      )}
    </div>
  );
}

/* ========================= FORM CORE (sin mapa ni imágenes) ========================= */
export default function PropertyFormCore({ form, set, setDyn }) {
  const dynDefs = useMemo(() => CATEGORY_FIELDS[form.category] || [], [form.category]);

  // ⬇️ Relleno automático: si se cambia a Hospedaje y no hay unidad, poner "noche"
  React.useEffect(() => {
    if (form.operation === "Hospedaje" && !form.priceUnit) {
      set("priceUnit", "noche");
    }
  }, [form.operation, form.priceUnit, set]);

  // ⬇️ Hidrata los campos hosp* desde dynamic.hospedaje si vienen vacíos
  React.useEffect(() => {
    if (form.operation !== "Hospedaje") return;
    const src = form?.dynamic?.hospedaje || {};
    const updates = {};
    if (form.hospGuests == null && src.guests != null) updates.hospGuests = Number(src.guests);
    if (form.hospRooms == null && src.rooms != null) updates.hospRooms = Number(src.rooms);
    if (form.hospBeds == null && src.beds != null) updates.hospBeds = Number(src.beds);
    if (form.hospBathrooms == null && src.bathrooms != null) updates.hospBathrooms = Number(src.bathrooms);
    if (Object.keys(updates).length) {
      Object.entries(updates).forEach(([k, v]) => set(k, v));
    }
  }, [form.operation, form?.dynamic?.hospedaje, set]);

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
      {/* Título */}
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Título</label>
        <input
          className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          autoComplete="off"
        />
      </div>

      {/* Operación */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Operación</label>
        <div className="flex flex-wrap gap-2">
          {["Venta", "Renta", "Compra/Renta", "Hospedaje"].map((op) => (
            <label
              key={op}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${form.operation === op
                ? "border-brand-primary bg-brand-sand/50 text-brand-primary"
                : "border-brand-fog hover:bg-gray-50"
                }`}
            >
              <input
                type="radio"
                name="operation"
                value={op}
                checked={form.operation === op}
                onChange={() => set("operation", op)}
                className="peer hidden"
              />
              {op}
            </label>
          ))}
        </div>
      </div>

      {/* ===== HOSPEDAJE ===== */}
      {form.operation === "Hospedaje" && (
        <>
          {/* (Desktop alignment spacer) — oculto en móvil */}
          <div className="hidden md:block" aria-hidden="true"></div>

          <MoneyInput
            label="Precio (MXN)"
            value={form.price}
            onChangeNumber={(num) => set("price", num)}
            placeholder="Ej. 2,500.00"
          />

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Unidad de precio</label>
            <select
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.priceUnit || "noche"}
              onChange={(e) => set("priceUnit", e.target.value)}
            >
              <option value="noche">Por noche</option>
              <option value="semana">Por semana</option>
              <option value="mes">Por mes</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Huéspedes</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.hospGuests ?? form.dynamic?.hospedaje?.guests ?? ""}
              onChange={(e) => set("hospGuests", e.target.value === "" ? null : Number(e.target.value))}
              placeholder="Ej. 15"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Habitaciones</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.hospRooms ?? form.dynamic?.hospedaje?.rooms ?? ""}
              onChange={(e) => set("hospRooms", e.target.value === "" ? null : Number(e.target.value))}
              placeholder="Ej. 4"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Camas</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.hospBeds ?? form.dynamic?.hospedaje?.beds ?? ""}
              onChange={(e) => set("hospBeds", e.target.value === "" ? null : Number(e.target.value))}
              placeholder="Ej. 16"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Baños</label>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.5"
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.hospBathrooms ?? form.dynamic?.hospedaje?.bathrooms ?? ""}
              onChange={(e) => set("hospBathrooms", e.target.value === "" ? null : Number(e.target.value))}
              placeholder="Ej. 4"
              autoComplete="off"
            />
          </div>
        </>
      )}

      {/* ===== VENTA / RENTA ===== */}
      {form.operation !== "Hospedaje" && (
        <>
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Categoría</label>
            <select
              className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              value={form.category || ""}
              onChange={(e) => set("category", e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <MoneyInput
            label="Precio (MXN)"
            value={form.price}
            onChangeNumber={(num) => set("price", num)}
            placeholder="Ej. 12,500,000.00"
          />

          <SizeRangeField
            label="m² construidos (opcional)"
            numberValue={form.builtArea ?? null}
            minValue={form.builtAreaMin ?? null}
            maxValue={form.builtAreaMax ?? null}
            labelValue={form.builtAreaLabel || ""}
            onChangeNumber={(num) => set("builtArea", num)}
            onChangeMin={(num) => set("builtAreaMin", num)}
            onChangeMax={(num) => set("builtAreaMax", num)}
            onChangeLabel={(str) => set("builtAreaLabel", str)}
            placeholderNumber="Ej. 180"
            placeholderMin="Mín. (p. ej. 150)"
            placeholderMax="Máx. (p. ej. 220)"
          />

          <SizeRangeField
            label="Superficie (m²) (opcional)"
            numberValue={form.area ?? null}
            minValue={form.areaMin ?? null}
            maxValue={form.areaMax ?? null}
            labelValue={form.areaLabel || ""}
            onChangeNumber={(num) => set("area", num)}
            onChangeMin={(num) => set("areaMin", num)}
            onChangeMax={(num) => set("areaMax", num)}
            onChangeLabel={(str) => set("areaLabel", str)}
            placeholderNumber="Ej. 250"
            placeholderMin="Mín. (p. ej. 200)"
            placeholderMax="Máx. (p. ej. 300)"
          />

          {dynDefs.length > 0 && (
            <div className="md:col-span-2">
              <h3 className="mb-3 font-heading text-base font-bold text-[#0f172a]">
                Características de {form.category}
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                {dynDefs.map((d) => (
                  <DynField
                    key={d.name}
                    def={d}
                    value={form.dynamic?.[d.name]}
                    onChange={(v) => setDyn(d.name, v)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Comunes */}
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Descripción</label>
        <textarea
          rows={4}
          className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="md:col-span-2">
        <label className="inline-flex items-center gap-2 text-sm text-[#0f172a]">
          <input
            type="checkbox"
            checked={!!form.petFriendly}
            onChange={(e) => set("petFriendly", e.target.checked)}
            className="h-4 w-4 rounded border-brand-fog text-brand-primary focus:ring-brand-primary/40"
          />
          Pet-friendly
        </label>
      </div>
    </div>
  );
}