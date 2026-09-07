// src/hooks/useFilteredProperties.js
import { useMemo } from "react";

const isNil = (v) => v == null || v === "";
const normStr = (s) => String(s ?? "").toLowerCase();

function matchNumberMin(propVal, min) {
  if (isNil(min)) return true;
  const n = Number(propVal);
  return Number.isFinite(n) && n >= Number(min);
}
function matchBoolean(propVal, want) {
  if (isNil(want)) return true;                 // sin filtro
  return Boolean(propVal) === Boolean(want);     // igualdad booleana estricta
}
function matchTextContains(propVal, needle) {
  if (isNil(needle)) return true;
  return normStr(propVal).includes(normStr(needle));
}

/** Lee un campo desde dynamic o directo; permite alias: string | string[] */
function getVal(property, keyOrKeys) {
  const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
  for (const k of keys) {
    const vDyn = property?.dynamic?.[k];
    if (!isNil(vDyn)) return vDyn;
    const vFlat = property?.[k];
    if (!isNil(vFlat)) return vFlat;
  }
  // si todos son nil, regresa undefined
  return undefined;
}

function applyFilters(property, filters) {
  if (!property) return false;
  const f = filters || {};

  // Operación
  if (f.operation && property.operation !== f.operation) return false;

  // Categoría
  if (f.category && property.category !== f.category) return false;

  // ===== Hospedaje =====
  if (f.operation === "Hospedaje") {
    const h = f.hosp || {};
    if (!matchNumberMin(getVal(property, ["hospGuests","guests"]),     h.guests))     return false;
    if (!matchNumberMin(getVal(property, ["hospRooms","rooms"]),       h.rooms))      return false;
    if (!matchNumberMin(getVal(property, ["hospBeds","beds"]),         h.beds))       return false;
    if (!matchNumberMin(getVal(property, ["hospBathrooms","bathrooms"]), h.bathrooms))return false;
    return true;
  }

  // Dinámicos
  const d = f.dynamic || {};

  // ===== Departamento =====
  if (f.category === "Departamento") {
    if (!matchNumberMin(getVal(property,"bedrooms"),  d.bedrooms))  return false;
    if (!matchNumberMin(getVal(property,"bathrooms"), d.bathrooms)) return false;
    if (!matchNumberMin(getVal(property,"parking"),   d.parking))   return false;
    if (!matchNumberMin(getVal(property,"floor"),     d.floor))     return false;
    if (!matchBoolean  (getVal(property,"hasElevator"), d.hasElevator)) return false;
    if (!matchTextContains(getVal(property,"amenities"), d.amenities))  return false;
  }

  // ===== Casa =====
  if (f.category === "Casa") {
    if (!matchNumberMin(getVal(property,"bedrooms"), d.bedrooms)) return false;
    if (!matchNumberMin(getVal(property,"bathrooms"), d.bathrooms)) return false;
    if (!matchNumberMin(getVal(property,"parking"), d.parking)) return false;
    if (!matchNumberMin(getVal(property,"floors"), d.floors)) return false;
    if (!matchBoolean  (getVal(property,"hasPatio"), d.hasPatio)) return false;
    if (!matchBoolean  (getVal(property,"hasGarden"), d.hasGarden)) return false;
  }

  // ===== Terreno =====
  if (f.category === "Terreno") {
    if (!matchNumberMin(getVal(property,"front"),  d.front))  return false;
    if (!matchNumberMin(getVal(property,"depth"),  d.depth))  return false;
    if (!matchTextContains(getVal(property,"landUse"), d.landUse)) return false;
    if (!matchBoolean  (getVal(property,"corner"), d.corner)) return false;
  }

  // ===== Oficina =====
  if (f.category === "Oficina") {
    if (!matchNumberMin(getVal(property,"privateOffices"), d.privateOffices)) return false;
    if (!matchNumberMin(getVal(property,"openSpace"),      d.openSpace))      return false;
    if (!matchNumberMin(getVal(property,"meetingRooms"),   d.meetingRooms))   return false;
    if (!matchNumberMin(getVal(property,"parking"),        d.parking))        return false;
    // Elevador: acepta hasElevator o elevator (alias)
    if (!matchBoolean(getVal(property, ["hasElevator","elevator"]), d.hasElevator)) return false;
  }

  // ===== Bodega =====
  if (f.category === "Bodega") {
    if (!matchNumberMin(getVal(property,"clearHeight"),  d.clearHeight))  return false;
    if (!matchNumberMin(getVal(property,"loadingDocks"), d.loadingDocks)) return false;
    if (!matchBoolean  (getVal(property,"ramp"),         d.ramp))         return false;
    if (!matchNumberMin(getVal(property,"yard"),         d.yard))         return false;
    if (!matchNumberMin(getVal(property,"power"),        d.power))        return false;
  }

  // ===== Hotel =====
  if (f.category === "Hotel") {
    if (!matchNumberMin(getVal(property,"rooms"), d.rooms)) return false;
    if (!matchNumberMin(getVal(property,"keys"),  d.keys))  return false;
    if (!matchNumberMin(getVal(property,"stars"), d.stars)) return false;
    if (!matchBoolean  (getVal(property,"hasRestaurant"), d.hasRestaurant)) return false;
    if (!matchBoolean  (getVal(property,"hasPool"),       d.hasPool))       return false;
  }

  // ===== Local =====
  if (f.category === "Local") {
    if (!matchNumberMin(getVal(property,"rentableArea"), d.rentableArea)) return false;
    if (!matchNumberMin(getVal(property,"bathrooms"),    d.bathrooms))    return false;
    if (!matchTextContains(getVal(property,"floorNumber"), d.floorNumber))return false;
    if (!matchBoolean  (getVal(property,"hasStorage"),   d.hasStorage))   return false;
  }

  return true;
}

export default function useFilteredProperties(properties, filters) {
  return useMemo(() => {
    if (!Array.isArray(properties) || properties.length === 0) return [];
    return properties.filter((p) => applyFilters(p, filters));
  }, [properties, filters]);
}