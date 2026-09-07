import React from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { generatePropertyPdf } from "./PropertyPdf.js";

/* ===== i18n y normalización ===== */
const pickTextI18n = (v, lang = "es") => {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const take = (x) => (typeof x === "string" && x.trim() ? x : null);
    return take(v[lang]) ?? take(v.es) ?? take(v.en) ?? "";
  }
  return String(v ?? "");
};

const buildMedia = (data) => {
  const imgs = Array.isArray(data.images)
    ? data.images.map((x) =>
        typeof x === "string"
          ? { kind: "image", url: x }
          : { kind: "image", url: x?.url, poster: x?.poster, ...x }
      ).filter((x) => x?.url)
    : [];
  const vids = Array.isArray(data.videos)
    ? data.videos.map((x) =>
        typeof x === "string"
          ? { kind: "video", url: x }
          : { kind: "video", url: x?.url, poster: x?.poster, ...x }
      ).filter((x) => x?.url)
    : [];
  let media = Array.isArray(data.media)
    ? data.media.map((m) => {
        if (!m) return null;
        if (m.kind === "video") return { kind: "video", url: m.url, poster: m.poster };
        return { kind: "image", url: m.url || m };
      }).filter(Boolean)
    : [...imgs, ...vids];
  return media;
};

const firstRealImage = (mediaArr) => {
  if (!Array.isArray(mediaArr)) return null;
  const m = mediaArr.find(
    (m) => m && m.kind === "image" && m.url && !String(m.url).startsWith("data:image/svg+xml")
  );
  return m?.url || null;
};

const makePdfPayloadFromSnapshot = (snap, lang = "es") => {
  const data = snap.data() || {};
  const media = buildMedia(data);
  return {
    id: snap.id,
    title: pickTextI18n(data.title, lang) || "Propiedad",
    address: pickTextI18n(data.normalizedAddress || data.address, lang) || "",
    description: pickTextI18n(data.description, lang) || "",
    price: typeof data.price === "number" ? data.price : null,
    image: firstRealImage(media),
    images: Array.isArray(data.images) ? data.images : [],
    builtArea: data.builtArea ?? null,
    area: data.area ?? null,
    category: data.category || data.tipo || "Otros",
    tipo: data.tipo || data.category || "Otros",
    operation: data.operation || data.op,
    op: data.op || data.operation,
    dynamic: data.dynamic || {},
  };
};

/**
 * Botón para generar PDF.
 * - Puedes pasar:
 *   1) `property`  (objeto completo)
 *   2) `propertyId` (leerá "properties/{id}")
 *   3) `docPath`    (ruta completa, ej. "properties/abc123")
 */
export default function PropertyPdfButton({
  propertyId,
  docPath,
  property,
  lang = "es",
  filename,
  brand = { name: "Propiedades", url: "propiedades.com", logo: null },
  className = "",
  children,
  onError,
}) {
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    try {
      setLoading(true);

      // Debug visible en consola
      console.debug("[PDF] click -> props:", { propertyId, docPath, property });

      // 0) Validación
      if (!property && !propertyId && !docPath) {
        alert("Falta pasar `property`, `propertyId` o `docPath` al botón PDF.");
        console.warn("[PDF] No se pasó property/propertyId/docPath");
        return;
      }

      // 1) Construir payload
      let payload = property || null;

      if (!payload) {
        // ruta completa tiene prioridad si viene
        if (docPath) {
          const snap = await getDoc(doc(db, docPath));
          console.debug("[PDF] getDoc(docPath) -> exists?", snap.exists());
          if (!snap.exists()) {
            alert("Documento no encontrado: " + docPath);
            return;
          }
          payload = makePdfPayloadFromSnapshot(snap, lang);
        } else if (propertyId) {
          const snap = await getDoc(doc(db, "properties", propertyId));
          console.debug("[PDF] getDoc(propertyId) -> exists?", snap.exists());
          if (!snap.exists()) {
            alert("Propiedad no encontrada: " + propertyId);
            return;
          }
          payload = makePdfPayloadFromSnapshot(snap, lang);
        }
      }

      console.debug("[PDF] payload listo:", payload);

      // 2) Generar PDF
      await generatePropertyPdf(payload, {
        lang,
        filename: filename || `ficha-${(payload?.id || "prop")}.pdf`,
        brand,
      });

      console.debug("[PDF] generado OK");
    } catch (e) {
      console.error("[PDF] error", e);
      onError?.(e);
      alert(lang === "en" ? "Could not generate the PDF." : "No se pudo generar el PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={[
        "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold",
        "border-gray-300 text-gray-800 hover:bg-gray-50 disabled:opacity-60",
        className,
      ].join(" ")}
    >
      <span className="material-symbols-outlined text-base">picture_as_pdf</span>
      {loading
        ? (lang === "en" ? "Generating…" : "Generando…")
        : (children || (lang === "en" ? "View brochure (PDF)" : "Ver ficha"))}
    </button>
  );
}