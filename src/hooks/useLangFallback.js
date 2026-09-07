// Devuelve obj[lang] || obj.es || "" (para strings)
// Para arrays (tags) devuelve [] por defecto
export function pickI18n(obj, lang = "es") {
  if (!obj || typeof obj !== "object") return "";
  const v = obj[lang];
  if (v != null) return v;
  if (obj.es != null) return obj.es;
  return "";
}

export function pickI18nArray(obj, lang = "es") {
  const v = pickI18n(obj, lang);
  return Array.isArray(v) ? v : (typeof v === "string" && v ? v.split(",").map(s=>s.trim()).filter(Boolean) : []);
}