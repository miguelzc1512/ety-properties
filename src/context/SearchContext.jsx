// src/context/SearchContext.jsx
import { createContext, useContext, useMemo, useState } from "react";

/* ================= I18N helpers centralizados ================= */
// Operación: valor canónico en ES (lo que guardamos en filtros)
export const OPS = [
  { es: "Venta",     url: "buy",  label: { es: "Venta",     en: "Buy"  } },
  { es: "Renta",     url: "rent", label: { es: "Renta",     en: "Rent" } },
  { es: "Hospedaje", url: "stay", label: { es: "Hospedaje", en: "Accommodation" } },
];

// Categorías: id canónica en ES (lo que guardamos en filtros)
export const CATEGORIES = [
  { id: "Departamento", label: { es: "Departamento", en: "Apartment" } },
  { id: "Casa",         label: { es: "Casa",         en: "House" } },
  { id: "Terreno",      label: { es: "Terreno",      en: "Land" } },
  { id: "Oficina",      label: { es: "Oficina",      en: "Office" } },
  { id: "Bodega",       label: { es: "Bodega",       en: "Warehouse" } },
  { id: "Hotel",        label: { es: "Hotel",        en: "Hotel" } },
  { id: "Otros",        label: { es: "Otros",        en: "Other" } },
];

// --- mapeos útiles (para URL/labels) ---
export const opUrlToES = (urlVal) =>
  OPS.find((o) => o.url === String(urlVal || "").toLowerCase())?.es || null;

export const opEStoUrl = (esVal) =>
  OPS.find((o) => o.es === esVal)?.url || null;

export const catIdToLabel = (id, lang = "es") =>
  CATEGORIES.find((c) => c.id === id)?.label?.[lang] || id || "";

export const opEsToLabel = (esVal, lang = "es") =>
  OPS.find((o) => o.es === esVal)?.label?.[lang] || esVal || "";

/* ============================================================= */

const SearchContext = createContext(null);

// --- Utilidad opcional para sincronizar URL (?q=...&op=buy|rent|stay&tipo=Casa)
function setURLParams(patch = {}) {
  const url = new URL(window.location.href);
  const sp = new URLSearchParams(url.search);
  Object.entries(patch).forEach(([k, v]) => {
    if (v == null || String(v).trim() === "") sp.delete(k);
    else sp.set(k, String(v).trim());
  });
  url.search = sp.toString();
  window.history.pushState({}, "", url.toString());
}

export function SearchProvider({ children }) {
  // Lo que el usuario “buscó” (entrada rápida)
  const [tipo, setTipo] = useState(null); // ej: "Casa" (ES, para UI rápida)
  const [q, setQ] = useState("");         // ej: "Polanco, alberca"

  // Filtros compartidos
  // ⚠️ Guardamos SIEMPRE valores canónicos en ES
  const [filters, setFilters] = useState({
    // filtros clásicos (si los usas en el futuro)
    types: [],
    priceMin: null,
    priceMax: null,
    bedrooms: null,
    bathrooms: null,
    year: null,

    // operación/categoría (ES canónico)
    operation: null,  // "Venta" | "Renta" | "Hospedaje"
    category: null,   // "Casa" | "Departamento" | ...

    // dinámicos por categoría
    dynamic: {},

    // filtros de hospedaje
    hosp: {},
  });

  // Setters convenientes
  const setOperation = (opES) =>
    setFilters((prev) => ({
      ...prev,
      operation: opES ?? null,               // ← ES
      category: opES === "Hospedaje" ? null : prev.category,
      dynamic: opES === "Hospedaje" ? {} : prev.dynamic,
      hosp: prev.hosp,
    }));

  const setCategory = (catES) =>
    setFilters((prev) => ({
      ...prev,
      category: catES ?? null,               // ← ES
      dynamic: {},
    }));

  const setDynamic = (patch) =>
    setFilters((prev) => ({
      ...prev,
      dynamic: { ...(prev.dynamic ?? {}), ...(patch || {}) },
    }));

  const setHosp = (patch) =>
    setFilters((prev) => ({
      ...prev,
      hosp: { ...(prev.hosp ?? {}), ...(patch || {}) },
    }));

  // Helpers para sincronizar URL (opcionales)
  const setQueryAndURL = (value) => {
    setQ(value || "");
    setURLParams({ q: value || null });
  };

  // value memorizado
  const value = useMemo(
    () => ({
      // búsqueda rápida
      tipo, setTipo,
      q, setQ,
      setQueryAndURL,

      // filtros
      filters, setFilters,
      setOperation, setCategory, setDynamic, setHosp,

      // utilidades URL
      setURLParams,

      // i18n helpers centralizados (útiles para otros comp.)
      OPS,
      CATEGORIES,
      opUrlToES,
      opEStoUrl,
      catIdToLabel,
      opEsToLabel,

      // reset global
      resetAll: () => {
        setTipo(null);
        setQ("");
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
        setURLParams({ q: null, op: null, tipo: null });
      },
    }),
    [tipo, q, filters]
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export const useSearch = () => {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error("useSearch debe usarse dentro de <SearchProvider>");
  return ctx;
};