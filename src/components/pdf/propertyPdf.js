// src/components/pdf/PropertyPdf.js
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ================= helpers ================= */

/** Dibuja una URL de imagen en un canvas y devuelve dataURL (JPEG). */
function dataUrlFromImgElement(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || 1;
        c.height = img.naturalHeight || 1;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve(c.toDataURL("image/jpeg", 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Acepta dataURL, URL (png/jpg/webp/svg) o svg crudo y devuelve un dataURL. */
async function loadAsDataURL(src) {
  if (!src) return null;
  if (String(src).startsWith("data:image")) return src;

  if (typeof src === "string" && src.trim().startsWith("<svg")) {
    const svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src.trim());
    const jpg = await dataUrlFromImgElement(svg);
    return jpg || svg;
  }

  try {
    try {
      const res = await fetch(src, { mode: "cors", cache: "no-cache" });
      if (res.ok) {
        const blob = await res.blob();
        if (/^image\/(png|jpe?g)$/i.test(blob.type)) {
          const fr = new FileReader();
          const p = new Promise((r) => (fr.onload = () => r(fr.result)));
          fr.readAsDataURL(blob);
          const direct = await p;
          if (direct) return direct;
        }
        const tmp = URL.createObjectURL(blob);
        const viaCanvas = await dataUrlFromImgElement(tmp);
        URL.revokeObjectURL(tmp);
        if (viaCanvas) return viaCanvas;
      }
    } catch {}
    return await dataUrlFromImgElement(src);
  } catch {
    return null;
  }
}

function inferImgFormat(dataUrl) {
  if (!dataUrl) return "JPEG";
  const m = /^data:image\/(png|jpeg|jpg)/i.exec(dataUrl);
  if (!m) return "JPEG";
  return m[1].toUpperCase() === "JPG" ? "JPEG" : m[1].toUpperCase();
}

const C = {
  text: [26, 32, 44],
  subtle: [96, 112, 128],
  badge: [0, 166, 81],
  line: [225, 229, 235],
  tableHead: [240, 244, 248],
};

const fmtMXN = (n) =>
  typeof n === "number"
    ? n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })
    : "";

const i18n = (v, lang = "es") => {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const take = (x) => (typeof x === "string" && x.trim() ? x : null);
    return take(v[lang]) ?? take(v.es) ?? take(v.en) ?? "";
  }
  return String(v ?? "");
};

function ensureSpace(doc, y, h, W, H, margin) {
  const bottomLimit = H - margin - 60;
  if (y + h > bottomLimit) {
    doc.addPage();
    return margin;
  }
  return y;
}

const pushRow = (rows, label, value) => {
  const ok = !(value === undefined || value === null || value === "" || Number.isNaN(value));
  if (ok) rows.push([label, String(value)]);
};

/* =============== data builders =============== */
function buildFeatures(property, lang = "es") {
  const t = (es, en) => (lang === "en" ? en : es);
  const d = property?.dynamic || {};
  const category = property?.tipo || property?.category || "Otros";
  const op = property?.op || property?.operation;
  const isStay = String(op || "").toLowerCase() === "hospedaje";

  const norm = {
    bedrooms: d.bedrooms ?? d.rooms,
    bathrooms: d.bathrooms,
    parking: d.parking,
    floor: d.floor ?? d.level ?? d.floorIndex,
    floors: d.floors,
    openSpace: d.openSpace,
    hasElevator: d.hasElevator ?? d.elevator ?? property?.hasElevator ?? property?.elevator,
    rentableArea: d.rentableArea,
    floorNumber: d.floorNumber,
    hasStorage: d.hasStorage,
    ageYears: d.ageYears ?? d.edad ?? d.age,
    air: d.airConditioning ?? d.ac ?? d.acondicionamiento,
    bathroomType: d.bathroomType,
  };

  const hosp = {
    guests: d?.hospedaje?.guests ?? d.guests,
    rooms: d?.hospedaje?.rooms ?? d.rooms,
    beds: d?.hospedaje?.beds ?? d.beds,
    bathrooms: d?.hospedaje?.bathrooms ?? d.bathrooms,
  };

  const rows = [];
  if (isStay) {
    pushRow(rows, t("Huéspedes", "Guests"), hosp.guests);
    pushRow(rows, t("Habitaciones", "Bedrooms"), hosp.rooms);
    pushRow(rows, t("Camas", "Beds"), hosp.beds);
    pushRow(rows, t("Baños", "Baths"), hosp.bathrooms);
    return rows;
  }

  pushRow(rows, t("Estacionamiento", "Parking"), norm.parking);
  pushRow(rows, t("Ubicación (piso)", "Floor (level)"), norm.floor);
  pushRow(rows, t("Recámaras", "Bedrooms"), norm.bedrooms);
  pushRow(rows, t("Baños", "Bathrooms"), norm.bathrooms);
  pushRow(rows, t("Niveles/Pisos", "Floors"), norm.floors);
  pushRow(rows, t("Área abierta", "Open area"), norm.openSpace != null ? `${norm.openSpace} m²` : null);
  pushRow(rows, t("Elevador", "Elevator"), norm.hasElevator ? t("Sí", "Yes") : null);
  pushRow(rows, t("Edad del inmueble", "Age of the property"), norm.ageYears != null ? `${norm.ageYears} ${t("años", "years")}` : null);
  pushRow(rows, t("Acondicionamiento", "Fit-out"), norm.air);
  pushRow(rows, t("Tipo de baño", "Bathroom type"), norm.bathroomType);

  if (category === "Local") {
    pushRow(rows, t("Superficie rentable", "Rentable area"), norm.rentableArea != null ? `${norm.rentableArea} m²` : null);
    pushRow(rows, t("Nivel", "Level"), norm.floorNumber);
    pushRow(rows, t("Bodega/almacén", "Storage"), norm.hasStorage ? t("Sí", "Yes") : null);
  }

  pushRow(rows, t("Tamaño de construcción", "Built area"), property?.builtArea != null ? `${property.builtArea} m²` : null);
  pushRow(rows, t("Tamaño del terreno", "Lot size"), property?.area != null ? `${property.area} m²` : null);
  return rows;
}

function buildServices(property, lang = "es") {
  const t = (es, en) => (lang === "en" ? en : es);
  const d = property?.dynamic || {};
  const amenities = Array.isArray(d.amenities)
    ? d.amenities
    : d.amenities
    ? String(d.amenities).split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const flags = [];
  if (d.electricity) flags.push(t("Electricidad", "Electricity"));
  if (d.fireSystem || d.sistemaContraIncendio) flags.push(t("Sistema contra incendio", "Fire system"));
  if (d.phone || d.telephony) flags.push(t("Telefonía", "Telephony"));
  if (d.security || d.vigilancia) flags.push(t("Vigilancia", "Security"));
  return [...new Set([...flags, ...amenities])];
}

const pickMainImage = (property) => {
  if (property?.image) return property.image;
  const list = Array.isArray(property?.images) ? property.images : [];
  const first = list.find((it) => (typeof it === "string" ? it : it?.url));
  return typeof first === "string" ? first : first?.url || null;
};

/* ================= main ================= */
export async function generatePropertyPdf(property, opts = {}) {
  const {
    lang = "es",
    filename = "ficha.pdf",
    brand = { name: "Propiedades", url: "", logo: null },
  } = opts;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595, H = 842, margin = 32;

  doc.setTextColor(...C.text);
  let y = margin;

  /* ===== Header: logo (con aspecto) ===== */
  let headerBlockH = 44;

  if (brand.logo) {
    const logoData = await loadAsDataURL(brand.logo);
    if (logoData) {
      // Mantener aspecto dentro de 280x68
      const maxW = 280, maxH = 68;
      let drawW = maxW, drawH = maxH;

      try {
        const img = new Image();
        img.src = logoData;
        await new Promise((r) => (img.onload = r));
        const iw = img.naturalWidth || maxW;
        const ih = img.naturalHeight || maxH;
        const scale = Math.min(maxW / iw, maxH / ih);
        drawW = Math.round(iw * scale);
        drawH = Math.round(ih * scale);
      } catch {}

      const fmt = inferImgFormat(logoData);
      doc.addImage(logoData, fmt, margin, y - 6, drawW, drawH);
      headerBlockH = Math.max(headerBlockH, drawH );
    }
  } else if (brand.name) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(brand.name, margin, y + 12);
  }

  y += headerBlockH + 8;

 /* ===== Fila del precio (propia, antes del eyebrow/título) ===== */
const price = typeof property?.price === "number" ? fmtMXN(property.price) : "";
if (price) {
  const badge = `${price} ${lang === "en" ? "" : "MXN"}`.trim();

  // 1) Asegura misma fuente/tamaño para medir y dibujar
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);

  // 2) Calcula ancho con esa fuente y aplica padding simétrico
  const padX = 12;                     // padding lateral
  const rectH = 30;
  const textW = doc.getTextWidth(badge);
  const bw = textW + padX * 2;         // ancho total del badge

  // 3) Dibuja rect y texto usando el mismo origen X
  const rectX = W - margin - bw;
  const rectY = y - 6;

  // Azul marca (ajústalo si quieres)
  doc.setFillColor(0, 60, 86);        // #113952 aprox
  doc.roundedRect(rectX, rectY, bw, rectH, 7, 7, "F");

  doc.setTextColor(255, 255, 255);
  doc.text(badge, rectX + padX, y + 12);
  doc.setTextColor(...C.text);
}
y += 42; // altura de la fila del badge + respirito

  /* ===== Eyebrow: operación • categoría ===== */
  const opRaw = property?.op || property?.operation || "";
  const catRaw = property?.tipo || property?.category || "";
  const eyebrow = [opRaw, catRaw].map(String).filter(Boolean).join(" • ").toUpperCase();
  if (eyebrow) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C.subtle);
    doc.text(eyebrow, margin, y);
    doc.setTextColor(...C.text);
    y += 18; // separación con el título
  }

  /* ===== Título: usa TODO el ancho disponible ===== */
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  const titleRaw =
    i18n(property?.title, lang) ||
    (lang === "en" ? "PROPERTY DETAILS" : "DETALLES DE LA PROPIEDAD");
  const usableWForTitle = W - margin * 2;
  const titleLines = doc.splitTextToSize(String(titleRaw).toUpperCase(), usableWForTitle);
  const titleLH = 20;
  for (let i = 0; i < titleLines.length; i++) {
    doc.text(titleLines[i], margin, y + i * titleLH);
  }
  y += titleLines.length * titleLH;

  /* ===== Dirección ===== */
  const address = i18n(property?.address, lang);
  if (address) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...C.subtle);
    const lines = doc.splitTextToSize(address, W - margin * 2);
    for (let i = 0; i < lines.length; i++) {
      doc.text(lines[i], margin, y + 8 + i * 14);
    }
  }
  doc.setTextColor(...C.text);
  y += 38;

  /* ===== Separador ===== */
  doc.setDrawColor(...C.line);
  doc.line(margin, y, W - margin, y);
  y += 14;

  /* ===== Imagen + características ===== (tabla más ancha) */
  const leftW = 280, leftH = 205, gap = 14;
  const rightX = margin + leftW + gap;
  const rightW = W - margin - rightX;

  let bottomLeft = y, bottomRight = y;

  const mainImageSrc = pickMainImage(property);
  let drewImage = false;
  if (mainImageSrc) {
    const imgData = await loadAsDataURL(mainImageSrc);
    if (imgData) {
      let imgW = leftW - 6, imgH = leftH - 6;
      try {
        const i = new Image();
        i.src = imgData;
        await new Promise((res) => (i.onload = res));
        if (i.naturalWidth && i.naturalHeight) {
          const r = Math.min((leftW - 6) / i.naturalWidth, (leftH - 6) / i.naturalHeight);
          imgW = Math.round(i.naturalWidth * r);
          imgH = Math.round(i.naturalHeight * r);
        }
      } catch {}
      const x = margin + (leftW - imgW) / 2;
      const yImg = y + (leftH - imgH) / 2;
      doc.setDrawColor(...C.line);
      doc.roundedRect(margin, y, leftW, leftH, 8, 8);
      const fmt = inferImgFormat(imgData);
      doc.addImage(imgData, fmt, x, yImg, imgW, imgH, undefined, "FAST");
      drewImage = true;
      bottomLeft = y + leftH;
    }
  }
  if (!drewImage) {
    doc.setDrawColor(...C.line);
    doc.roundedRect(margin, y, leftW, leftH, 8, 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C.subtle);
    doc.text(lang === "en" ? "No image" : "Sin imagen", margin + leftW / 2 - 24, y + leftH / 2);
    doc.setTextColor(...C.text);
    bottomLeft = y + leftH;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(lang === "en" ? "Features" : "Características", rightX, y + 12);

  const featureRows = buildFeatures(property, lang);
  autoTable(doc, {
    startY: y + 20,
    margin: { left: rightX, right: margin },
    tableWidth: rightW,
    head: [[lang === "en" ? "Feature" : "Característica", lang === "en" ? "Value" : "Valor"]],
    body: featureRows.length ? featureRows : [[lang === "en" ? "—" : "—", ""]],
    theme: "grid",
    styles: { font: "helvetica", fontSize: 10, cellPadding: 7, lineColor: C.line },
    headStyles: { fillColor: C.tableHead, textColor: C.text, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [252, 253, 255] },
  });
  bottomRight = doc.lastAutoTable.finalY;

  y = Math.max(bottomLeft, bottomRight) + 20;

  /* ===== Descripción ===== */
  y = ensureSpace(doc, y, 60, W, H, margin);
  doc.setDrawColor(...C.line);
  doc.line(margin, y, W - margin, y);
  y += 22;

  const desc =
    i18n(property?.description, lang) ||
    i18n(property?.desc, lang) ||
    i18n(property?.overview, lang) ||
    i18n(property?.dynamic?.description, lang) ||
    i18n(property?.dynamic?.notes, lang) ||
    (Array.isArray(property?.dynamic?.bulletPoints)
      ? property.dynamic.bulletPoints.filter(Boolean).join(". ") + "."
      : "");

  if (desc) {
    y = ensureSpace(doc, y, 90, W, H, margin);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(lang === "en" ? "Description" : "Descripción", margin, y);
    y += 32;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const lines = doc.splitTextToSize(desc, W - margin * 2);
    const lineH = 14;
    let lineY = y;
    for (const ln of lines) {
      lineY = ensureSpace(doc, lineY, lineH + 2, W, H, margin);
      doc.text(ln, margin, lineY);
      lineY += lineH;
    }
    y = lineY + 6;
  }

/* ===== Footer ===== */
doc.setDrawColor(...C.line);
doc.line(margin, H - margin - 16, W - margin, H - margin - 16);
doc.setFontSize(9);
doc.setTextColor(...C.subtle);

// --- Footer personalizado centrado ---
const left = brand.url || "ety-properties.com";
const phones = "55 5505 1036 • 55 1358 1400 • 55 5451 9406 • 55 4004 9511";
const right = new Date().toLocaleDateString("es-MX");

// Calculamos posiciones
const centerX = W / 2 - doc.getTextWidth(phones) / 2;

// Texto izquierda (URL)
doc.text(left, margin, H - margin);

// Texto centrado (teléfonos)
doc.text(phones, centerX, H - margin);

// Texto derecha (fecha)
doc.text(right, W - margin - doc.getTextWidth(right), H - margin);
  doc.save(filename);
}