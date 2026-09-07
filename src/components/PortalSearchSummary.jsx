// src/components/PortalSearchSummary.jsx
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useSearch } from "../context/SearchContext.jsx";
import { useLang } from "../context/LangContext.jsx";

function ensureDock() {
  if (typeof document === "undefined") return null;
  let el = document.getElementById("search-dock");
  if (!el) {
    el = document.createElement("div");
    el.id = "search-dock";
    el.style.position = "fixed";
    el.style.left = "0";
    el.style.right = "0";
    el.style.bottom = "16px";
    el.style.zIndex = "50";
    el.style.pointerEvents = "none";
    document.body.appendChild(el);
  }
  return el;
}

export default function PortalSearchSummary() {
  const {
    tipo, setTipo, q, setQ, filters, setFilters,
    OPS, CATEGORIES, opUrlToES, opEStoUrl, catIdToLabel, opEsToLabel
  } = useSearch();
  const { lang } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const T = {
    resultsFor: lang === "en" ? "Results for:" : "Resultados para:",
    noFilters: lang === "en" ? "No filters applied" : "Sin filtros aplicados",
    editLocationPH: lang === "en" ? "Edit location…" : "Editar ubicación…",
    save: lang === "en" ? "Save" : "Guardar",
    cancel: lang === "en" ? "Cancel" : "Cancelar",
    removeLocation: lang === "en" ? "Remove location" : "Quitar ubicación",
    clearAll: lang === "en" ? "Clear all" : "Limpiar todo",
    minFrom: lang === "en" ? "From" : "Desde",
    bedsShort: lang === "en" ? "bd." : "rec.",
    bathsShort: lang === "en" ? "ba." : "baños",
  };

  const [mount, setMount] = useState(null);
  useEffect(() => { setMount(ensureDock()); }, []);

  const setParam = (key, value) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (value == null || String(value).trim() === "") sp.delete(key);
    else sp.set(key, String(value).trim());
    navigate({ pathname: location.pathname, search: `?${sp.toString()}` }, { replace: true });
  };

  const [isEditingQ, setIsEditingQ] = useState(false);
  const [qDraft, setQDraft] = useState(q || "");
  const inputRef = useRef(null);
  const acRef = useRef(null);

  useEffect(() => setQDraft(q || ""), [q]);

  useEffect(() => {
    if (!isEditingQ) return;
    let cancelled = false;

    async function attachAutocomplete() {
      if (!window.google?.maps) return;
      try {
        if (!window.google.maps.places?.Autocomplete) {
          await window.google.maps.importLibrary?.("places");
        }
      } catch {}
      if (cancelled || !inputRef.current || !window.google?.maps?.places?.Autocomplete) return;

      acRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ["geocode"],
        fields: ["formatted_address", "geometry", "place_id"],
      });

      acRef.current.addListener("place_changed", () => {
        const place = acRef.current?.getPlace?.();
        if (place?.geometry?.location) {
          setQDraft(place.formatted_address || inputRef.current.value || "");
        }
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
  }, [isEditingQ]);

  const saveQ = () => {
    const val = (qDraft || "").trim();
    setParam("q", val || null);
    setQ(val);
    setIsEditingQ(false);
  };
  const clearQ = () => {
    setParam("q", null);
    setQ("");
    setIsEditingQ(false);
  };

  const [opMenuOpen, setOpMenuOpen] = useState(false);
  const opMenuRef = useRef(null);
  const opActiveES = filters.operation ?? opUrlToES(searchParams.get("op") || "") ?? null;

  const setOperation = (nextOpES) => {
    setFilters((prev) => ({
      ...prev,
      operation: nextOpES,
      category: nextOpES === "Hospedaje" ? null : prev.category,
      dynamic: nextOpES === "Hospedaje" ? {} : prev.dynamic,
    }));
    setParam("op", nextOpES ? opEStoUrl(nextOpES) : null);
    if (nextOpES === "Hospedaje") setParam("tipo", null);
    setOpMenuOpen(false);
  };
  const clearOperation = () => setOperation(null);

  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const catMenuRef = useRef(null);
  const catActiveES = filters.category ?? tipo ?? null;

  const setCategory = (nextCatES) => {
    setFilters((prev) => ({ ...prev, category: nextCatES, dynamic: {} }));
    setTipo(nextCatES);
    setParam("tipo", nextCatES || null);
    setCatMenuOpen(false);
  };
  const clearCategory = () => setCategory(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (opMenuOpen && !opMenuRef.current?.contains(e.target)) setOpMenuOpen(false);
      if (catMenuOpen && !catMenuRef.current?.contains(e.target)) setCatMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") {
        setOpMenuOpen(false);
        setCatMenuOpen(false);
        if (isEditingQ) { setIsEditingQ(false); setQDraft(q || ""); }
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, [opMenuOpen, catMenuOpen, isEditingQ, q]);

  const clearSimple = (key) => {
    setFilters((prev) => ({ ...prev, [key]: Array.isArray(prev[key]) ? [] : null }));
  };

  const chips = [];
  if (opActiveES) chips.push({ type: "op", icon: "store", label: opEsToLabel(opActiveES, lang), rawES: opActiveES });
  if (catActiveES) chips.push({ type: "cat", icon: "category", label: catIdToLabel(catActiveES, lang), rawES: catActiveES });

  if (filters?.types?.length) chips.push({ type: "types", icon: "category", label: filters.types.join(", ") });
  if (filters?.bedrooms)     chips.push({ type: "bedrooms", icon: "bed",      label: `${filters.bedrooms} ${T.bedsShort}` });
  if (filters?.bathrooms)    chips.push({ type: "bathrooms", icon: "bathtub",  label: `${filters.bathrooms} ${T.bathsShort}` });
  if (filters?.priceMin != null || filters?.priceMax != null) {
    const fmt = (n) => n?.toLocaleString(lang === "en" ? "en-US" : "es-MX", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
    const min = filters.priceMin ?? 0;
    const max = filters.priceMax ?? null;
    chips.push({ type: "price", icon: "payments", label: max ? `${fmt(min)} – ${fmt(max)}` : `${T.minFrom} ${fmt(min)}` });
  }
  if (filters?.year) chips.push({ type: "year", icon: "calendar_month", label: `${filters.year}` });

  if (!mount) return null;

  return createPortal(
    <div className="rounded-full border border-brand-fog bg-white/90 px-3 py-1.5 shadow-sm backdrop-blur pointer-events-auto">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <span className="hidden px-2 text-sm text-gray-500 md:inline">
            {T.resultsFor}
          </span>

          {/* Ubicación */}
          {isEditingQ ? (
            <div className="flex items-center gap-1 rounded-full bg-[#eef2f7] px-2.5 py-1">
              <span className="material-symbols-outlined text-[16px] text-[#334155]">search</span>
              <input
                ref={inputRef}
                value={qDraft}
                onChange={(e) => setQDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); saveQ(); }
                  if (e.key === "Escape") { e.preventDefault(); setIsEditingQ(false); setQDraft(q || ""); }
                }}
                autoFocus
                placeholder={T.editLocationPH}
                className="w-56 bg-transparent text-xs text-[#334155] outline-none placeholder:text-[#94a3b8]"
              />
              <button onClick={saveQ} className="rounded-md bg-brand-primary px-2 py-0.5 text-xs font-bold text-white hover:opacity-90">
                {T.save}
              </button>
              <button onClick={() => { setIsEditingQ(false); setQDraft(q || ""); }} className="rounded-md px-2 py-0.5 text-xs font-semibold text-[#334155] hover:bg-white/70">
                {T.cancel}
              </button>
            </div>
          ) : q ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-[#eef2f7] px-2.5 py-1 text-xs font-medium text-[#334155]">
              <span className="material-symbols-outlined text-[16px]">search</span>
              <span className="truncate max-w-[260px]" title={q}>{q}</span>
              <button onClick={() => setIsEditingQ(true)} className="ml-1 inline-flex items-center rounded px-1 py-0.5 text-[#334155] hover:bg-white/60" title={T.editLocationPH}>
                <span className="material-symbols-outlined text-[16px]">edit</span>
              </button>
              <button onClick={clearQ} className="inline-flex items-center rounded px-1 py-0.5 text-[#334155] hover:bg-white/60" title={T.removeLocation}>
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          ) : null}

          {/* Chips */}
          {chips.length === 0 && !q ? (
            <span className="px-2 text-sm text-gray-600">{T.noFilters}</span>
          ) : (
            chips.map((c, i) => {
              if (c.type === "op") {
                return (
                  <div
                    key={`op-${i}`}
                    ref={opMenuRef}
                    className="relative inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#eef2f7] px-2.5 py-1 text-xs font-medium text-[#334155]"
                    onClick={() => setOpMenuOpen((v) => !v)}
                  >
                    <span className="material-symbols-outlined text=[16px]">store</span>
                    {c.label}
                    <button onClick={(e) => { e.stopPropagation(); clearOperation(); }} className="rounded px-1 py-0.5 hover:bg-white/60">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>

                    {opMenuOpen && (
                      <div
                        className="absolute left-0 top-full z-30 mt-1 w-44 rounded-lg border border-brand-fog bg-white p-1 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {OPS.map((o) => (
                          <button
                            key={o.es}
                            onClick={() => setOperation(o.es)}
                            className={`block w-full rounded-md px-2 py-1.5 text-left text-xs ${
                              c.rawES === o.es ? "bg-brand-sand/50 font-semibold text-brand-primary" : "hover:bg-gray-50"
                            }`}
                          >
                            {o.label[lang]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              if (c.type === "cat") {
                const opIsStay = (opActiveES) === "Hospedaje";
                return (
                  <div
                    key={`cat-${i}`}
                    ref={catMenuRef}
                    className="relative inline-flex items-center gap-1 rounded-full bg-[#eef2f7] px-2.5 py-1 text-xs font-medium text-[#334155]"
                    onClick={() => !opIsStay && setCatMenuOpen((v) => !v)}
                    style={{ cursor: opIsStay ? "default" : "pointer" }}
                  >
                    <span className="material-symbols-outlined text-[16px]">category</span>
                    {c.label}
                    <button onClick={(e) => { e.stopPropagation(); clearCategory(); }} className="rounded px-1 py-0.5 hover:bg-white/60">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>

                    {catMenuOpen && !opIsStay && (
                      <div
                        className="absolute left-0 top-full z-30 mt-1 w-52 rounded-lg border border-brand-fog bg-white p-1 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {CATEGORIES.map((cat) => (
                          <button
                            key={cat.id}
                            onClick={() => setCategory(cat.id)}
                            className={`block w-full rounded-md px-2 py-1.5 text-left text-xs ${
                              c.rawES === cat.id ? "bg-brand-sand/50 font-semibold text-brand-primary" : "hover:bg-gray-50"
                            }`}
                          >
                            {cat.label[lang]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <span key={`${c.type}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-[#eef2f7] px-2.5 py-1 text-xs font-medium text-[#334155]">
                  <span className="material-symbols-outlined text-[16px]">{c.icon}</span>
                  {c.label}
                  <button
                    onClick={() => {
                      if (c.type === "types") clearSimple("types");
                      if (c.type === "bedrooms") clearSimple("bedrooms");
                      if (c.type === "bathrooms") clearSimple("bathrooms");
                      if (c.type === "year") clearSimple("year");
                      if (c.type === "price") setFilters((prev) => ({ ...prev, priceMin: null, priceMax: null }));
                    }}
                    className="rounded px-1 py-0.5 hover:bg-white/60"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </span>
              );
            })
          )}
        </div>

        {/* Botón limpiar: URL + estados + cerrar menús */}
        <div className="ml-auto">
          {(chips.length > 0 || q) && (
            <button
              onClick={() => {
                // URL
                navigate({ pathname: location.pathname, search: "" }, { replace: true });
                // Estados canónicos
                setQ("");
                setTipo(null);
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
                // Cierra menús si estaban abiertos
                setOpMenuOpen(false);
                setCatMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-primary ring-1 ring-brand-fog hover:bg-brand-sand/40"
              title={T.clearAll}
            >
              <span className="material-symbols-outlined text-[16px]">layers_clear</span>
              {T.clearAll}
            </button>
          )}
        </div>
      </div>
    </div>,
    mount
  );
}