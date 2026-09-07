import React from "react";
import { storage } from "../../../lib/firebase";
import { safeUUID } from "../../../utils/safeUUID";
import {
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

/* ===================== Configuración de límites ===================== */
const IMAGE_QUALITY = 0.82;           // 0..1 (solo para WEBP/JPEG)
const MAX_VIDEO_MB = 20;              // tamaño máximo del video
const MAX_VIDEO_SECONDS = 35;         // duración máxima permitida
const MAX_IMAGES = 50;                // límite máximo de imágenes

/* ===================== Utilidades ===================== */
function bytesToMB(b) { return b / (1024 * 1024); }
function humanMB(n) { return `${n.toFixed(2)} MB`; }

function readFileAsDataURL(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

async function getVideoDurationSeconds(file) {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = url;
    await new Promise((resolve, reject) => {
      const clean = () => {
        video.onloadedmetadata = null;
        video.onerror = null;
      };
      video.onloadedmetadata = () => { clean(); resolve(); };
      video.onerror = () => { clean(); reject(new Error("No se pudo leer la duración del video.")); };
    });
    if (Number.isNaN(video.duration) || !Number.isFinite(video.duration)) {
      throw new Error("Duración del video desconocida.");
    }
    return video.duration;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function compressImageToWebp(file, _, quality = IMAGE_QUALITY) {
  const dataUrl = await readFileAsDataURL(file);
  const img = new Image();
  img.src = dataUrl;
  await new Promise((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("No se pudo cargar la imagen para compresión."));
  });

  // Mantener resolución original
  const width = img.width;
  const height = img.height;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((res) => canvas.toBlob(res, "image/webp", quality));
  if (!blob) throw new Error("No se pudo comprimir la imagen.");

  const base = (file.name || "imagen").replace(/\.[a-z0-9]+$/i, "");
  const out = new File([blob], `${base}.webp`, { type: "image/webp" });
  return out;
}

/** Valida y, en su caso, transforma el archivo para subir */
async function prepareFileForUpload(file) {
  const isVideo = file.type?.startsWith("video");
  const isImage = file.type?.startsWith("image");

  if (isVideo) {
    if (bytesToMB(file.size) > MAX_VIDEO_MB) {
      throw new Error(`El video supera ${MAX_VIDEO_MB} MB (${humanMB(bytesToMB(file.size))}).`);
    }
    const dur = await getVideoDurationSeconds(file);
    if (dur > MAX_VIDEO_SECONDS) {
      throw new Error(`El video dura ${Math.ceil(dur)} s y el máximo es ${MAX_VIDEO_SECONDS} s.`);
    }
    return { file, kind: "video" };
  }

  if (isImage) {
    let out = file;
    try {
      out = await compressImageToWebp(file);
    } catch (e) {
      console.warn("Compresión falló; se sube original:", e);
    }

    return { file: out, kind: "image" };
  }

  throw new Error("Solo se admiten imágenes o videos.");
}

/** Sube un archivo a Storage (ya validado/preparado) */
async function uploadPrepared({ file, kind }, folder = "properties") {
  const id = safeUUID();
  const safeName = (file.name?.replace(/\s+/g, "_") || "file").slice(-120);
  const path = `${folder}/${id}-${safeName}`;
  const ref = storageRef(storage, path);
  const task = uploadBytesResumable(ref, file);
  await new Promise((res, rej) => task.on("state_changed", null, rej, res));
  const url = await getDownloadURL(task.snapshot.ref);
  return { url, storagePath: path, kind, name: file.name || safeName };
}

export async function deleteByPath(storagePath) {
  if (!storagePath) return;
  try {
    await deleteObject(storageRef(storage, storagePath));
  } catch { }
}

export default function PropertyImagesSection({ images = [], onChange }) {
  const [busy, setBusy] = React.useState(false);
  const [errors, setErrors] = React.useState([]);

  const addFiles = async (files) => {
    const arr = Array.from(files || []);
    if (!arr.length) return;

    setErrors([]);

    // 🧮 Contar cuántas imágenes hay actualmente
    const currentImagesCount = (images || []).filter(
      (m) => m.kind === "image" || /\.(jpg|jpeg|png|webp)$/i.test(m?.url || "")
    ).length;

    // 🧮 Contar cuántas nuevas son imágenes
    const newImagesCount = arr.filter((f) => f.type?.startsWith("image")).length;

    // 🚫 Validar límite de 15 imágenes
    if (currentImagesCount + newImagesCount > MAX_IMAGES) {
      setErrors([
        `Solo se permiten ${MAX_IMAGES} imágenes en total. Ya tienes ${currentImagesCount}.`,
      ]);
      return;
    }

    setBusy(true);
    const uploaded = [];
    const errs = [];

    for (const raw of arr) {
      try {
        const prepared = await prepareFileForUpload(raw);
        const up = await uploadPrepared(prepared);
        uploaded.push(up);
      } catch (e) {
        errs.push(`${raw.name || "archivo"}: ${e?.message || String(e)}`);
      }
    }

    if (uploaded.length) onChange([...(images || []), ...uploaded]);
    if (errs.length) setErrors((prev) => [...prev, ...errs]);
    setBusy(false);
  };

  const removeAt = async (idx) => {
    const item = images[idx];
    await deleteByPath(item?.storagePath);
    const next = [...images];
    next.splice(idx, 1);
    onChange(next);
  };

  const makePrimary = (idx) => {
    if (idx === 0) return;
    const next = [...images];
    const [img] = next.splice(idx, 1);
    next.unshift(img);
    onChange(next);
  };

  const onDragStart = (e, from) => {
    e.dataTransfer.setData("text/plain", String(from));
    e.dataTransfer.effectAllowed = "move";
  };
  const onDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };
  const onDrop = (e, to) => {
    e.preventDefault();
    const from = Number(e.dataTransfer.getData("text/plain"));
    if (Number.isNaN(from) || from === to) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#0f172a]">
        Medios (imágenes y videos)
      </label>

      {/* Móvil: grid 2 cols; Escritorio: vuelve a flex-wrap clásico */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:flex md:flex-wrap">
        {images.map((item, i) => {
          const isVideo =
            item?.kind === "video" || /\.mp4|\.mov|\.webm$/i.test(item?.url || "");
          return (
            <div
              key={i}
              className="relative h-28 w-full select-none overflow-hidden rounded-lg border border-brand-fog bg-gray-50 md:w-36"
              draggable
              onDragStart={(e) => onDragStart(e, i)}
              onDragOver={onDragOver}
              onDrop={(e) => onDrop(e, i)}
              title="Arrastra para reordenar"
            >
              {isVideo ? (
                <video
                  src={item.url}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                  loop
                />
              ) : (
                <img
                  src={item.url}
                  alt={`media-${i}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              )}

              {i === 0 && (
                <span className="absolute left-1 top-1 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white shadow">
                  Principal
                </span>
              )}
              {isVideo && (
                <span className="absolute right-1 top-1 rounded bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                  Video
                </span>
              )}

              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => makePrimary(i)}
                  className="rounded bg-white/90 px-2 py-0.5 text-[11px] font-semibold hover:bg-white"
                  title="Hacer principal"
                >
                  Principal
                </button>
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  className="rounded bg-white/90 px-2 py-0.5 text-[11px] text-red-600 hover:bg-white"
                  title="Quitar"
                >
                  Quitar
                </button>
              </div>

              {isVideo && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <svg
                    className="h-8 w-8 text-white/90 drop-shadow"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}

        {/* Botón de añadir */}
        <label
          className={`flex h-28 w-full cursor-pointer items-center justify-center rounded-lg border border-dashed border-brand-fog bg-white text-center text-sm text-[#475569] hover:bg-gray-50 md:w-36 ${busy ? "opacity-60" : "opacity-100"
            }`}
        >
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
            disabled={busy}
          />
          {busy ? (
            "Subiendo…"
          ) : (
            <span>
              Añadir
              <br />
              <span className="text-[11px] text-gray-500">
                Imágenes (máx. 15) o videos
              </span>
            </span>
          )}
        </label>
      </div>

      {!!errors.length && (
        <ul className="mt-2 list-disc pl-5 text-xs text-red-600">
          {errors.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
