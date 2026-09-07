// src/pages/admin/Properties.jsx
import { useEffect, useState } from "react";
import { db, functions } from "../../lib/firebase";
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs,
  orderBy, query, serverTimestamp, updateDoc, where, Timestamp,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";

import { useAuth } from "../../context/AuthContext";
import PropertyFormCore from "./sections/PropertyFormCore.jsx";
import PropertyMapSection from "./sections/PropertyMapSection.jsx";
import PropertyImagesSection, { deleteByPath as deleteImagePath } from "./sections/PropertyImagesSection.jsx";

/* ============================== CONSTANTES ============================== */
const MDASH = "\u2014";

/* ============================== FIREBASE IO ============================== */
const colRef = collection(db, "properties");
const usersCol = collection(db, "users");

const isTimestamp = (v) => v instanceof Timestamp || (v && typeof v.toDate === "function");

// Helper para edad
const timeSince = (ts) => {
  if (!isTimestamp(ts)) return MDASH;
  const date = ts.toDate();
  const seconds = Math.floor((new Date() - date) / 1000);

  let interval = seconds / 31536000;
  if (interval > 1) return `Hace ${Math.floor(interval)} años`;
  interval = seconds / 2592000;
  if (interval > 1) return `Hace ${Math.floor(interval)} meses`;
  interval = seconds / 86400;
  if (interval >= 2) return `Hace ${Math.floor(interval)} días`;
  if (interval >= 1) return `Ayer`;
  interval = seconds / 3600;
  if (interval > 1) return `Hace ${Math.floor(interval)} horas`;
  interval = seconds / 60;
  if (interval > 1) return `Hace ${Math.floor(interval)} min`;
  return `Hace unos instantes`;
};

// Helper i18n: extrae string desde {es,en} o devuelve string
const i18nText = (v, lang = "es") => {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") return v[lang] ?? v.es ?? v.en ?? "";
  return String(v ?? "");
};

// === Campos dinámicos con texto por categoría (los que sí queremos traducir) ===
const CATEGORY_TEXT_FIELDS = {
  Departamento: ["amenities"],
  Casa: [],
  Terreno: ["landUse"],
  Oficina: [],
  Bodega: [],
  Hotel: [],
  Otros: ["bulletPoints", "notes"],
};

// --- Detectores básicos de i18n ---
const hasI18nPair = (v) =>
  v && typeof v === "object" && typeof v.es === "string" && typeof v.en === "string" && v.es.trim() && v.en.trim();

const dynamicNeedsI18n = (p) => {
  const cat = p.category || "Otros";
  const d = p.dynamic || {};
  const textKeys = CATEGORY_TEXT_FIELDS[cat] || [];
  return textKeys.some((k) => {
    const val = d[k];
    if (val == null || val === "") return false;
    if (typeof val === "string") return true;           // falta i18n
    if (typeof val === "object" && !hasI18nPair(val)) return true; // objeto pero incompleto
    return false;
  });
};

// Estado i18n: "missing" | "stale" | "ok"
const getI18nStatus = (p) => {
  const titleOk = hasI18nPair(p.title);
  const descOk = hasI18nPair(p.description);
  if (!titleOk || !descOk) return "missing";
  if (dynamicNeedsI18n(p)) return "missing";

  const u = isTimestamp(p.updatedAt) ? p.updatedAt.toDate().getTime() : 0;
  const iu = isTimestamp(p.i18nUpdatedAt) ? p.i18nUpdatedAt.toDate().getTime() : 0;
  if (u > iu) return "stale";
  return "ok";
};

// carga según rol
async function loadPropsByRole({ user, role, userDoc }) {
  if (!user) return [];
  if (role === "admin") {
    const qy = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(qy);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  if (role === "user") {
    const qy = query(colRef, where("ownerUid", "==", user.uid), orderBy("createdAt", "desc"));
    const snap = await getDocs(qy);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  const ids = Array.isArray(userDoc?.allowedPropertyIds) ? userDoc.allowedPropertyIds : [];
  if (!ids.length) return [];
  const result = [];
  const chunks = [];
  for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
  for (const chunk of chunks) {
    const reads = chunk.map((id) => getDoc(doc(db, "properties", id)));
    const snaps = await Promise.all(reads);
    snaps.forEach((s) => { if (s.exists()) result.push({ id: s.id, ...s.data() }); });
  }
  result.sort((a, b) => {
    const ta = isTimestamp(a.createdAt) ? a.createdAt.toDate().getTime() : 0;
    const tb = isTimestamp(b.createdAt) ? b.createdAt.toDate().getTime() : 0;
    return tb - ta;
  });
  return result;
}

/* ========================= CARGA DE NOMBRES (ownerUid) ========================= */
const ownersCache = new Map(); // uid -> nombreMostrable

async function loadOwnerNames(uids = []) {
  const unique = [...new Set(uids.filter(Boolean))];
  const toFetch = unique.filter((u) => !ownersCache.has(u));
  if (toFetch.length === 0) {
    return Object.fromEntries(unique.map((u) => [u, ownersCache.get(u)]));
  }
  await Promise.all(
    toFetch.map(async (uid) => {
      try {
        const s = await getDoc(doc(usersCol, uid));
        if (s.exists()) {
          const d = s.data() || {};
          const name =
            (d.displayName && String(d.displayName).trim()) ||
            (d.email && String(d.email).trim()) ||
            MDASH;
          ownersCache.set(uid, name);
        } else {
          ownersCache.set(uid, MDASH);
        }
      } catch {
        ownersCache.set(uid, MDASH);
      }
      return null;
    })
  );
  return Object.fromEntries(unique.map((u) => [u, ownersCache.get(u)]));
}

/* ============================== UI AUX =============================== */
function ConfirmDialog({ open, title, message, confirmText = "Confirmar", cancelText = "Cancelar", onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl border border-brand-fog bg-white p-5 shadow-xl">
        <h3 className="font-heading text-lg font-bold text-[#0f172a]">{title}</h3>
        <p className="mt-2 text-sm text-[#475569]">{message}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onCancel} className="rounded-lg border border-brand-fog px-4 py-2 text-sm font-semibold hover:bg-gray-50">{cancelText}</button>
          <button onClick={onConfirm} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-heading font-bold text-white hover:opacity-90">{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

/* ======================== FORMULARIO (usa 3 secciones) ======================== */
function PropertyForm({ onCancel, onSaved, initial, ownerUid }) {
  // Normalizamos para editar, tomando ES si viniera {es,en}
  const normalizedInitial = initial ? {
    ...initial,
    title: i18nText(initial.title, "es"),
    description: i18nText(initial.description, "es"),
    address: i18nText(initial.address, "es") || initial.address || "",
    normalizedAddress: i18nText(initial.normalizedAddress, "es") || initial.normalizedAddress || null,
  } : null;

  const [form, setForm] = useState(
    normalizedInitial || {
      title: "",
      description: "",
      operation: "Venta",
      priceUnit: "noche",
      category: "Departamento",
      price: null,
      // ✅ metrajes: número y rango
      builtArea: null,
      builtAreaMin: null,
      builtAreaMax: null,
      builtAreaLabel: "",
      area: null,
      areaMin: null,
      areaMax: null,
      areaLabel: "",
      address: "",
      normalizedAddress: null,
      placeId: null,
      location: null,
      petFriendly: false,
      images: [],
      dynamic: {},
      hospTitle: "",
      hospGuests: null,
      hospRooms: null,
      hospBeds: null,
      hospBathrooms: null,
    }
  );

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setDyn = (k, v) => setForm((f) => ({ ...f, dynamic: { ...f.dynamic, [k]: v } }));

  const validate = () => {
    const errs = [];
    if (!form.title.trim()) errs.push("Título");
    if (form.price == null || Number(form.price) < 0) errs.push("Precio");
    if (!form.address.trim()) errs.push("Dirección");
    if (!form.location || !Number.isFinite(form.location.lat) || !Number.isFinite(form.location.lng)) {
      errs.push("Ubicación (elige del Autocomplete o ajusta en el mapa)");
    }
    if (form.operation === "Hospedaje" && !form.priceUnit) errs.push("Unidad de precio (Hospedaje)");
    return errs;
  };

  // 🔧 helper para construir etiqueta por si el UI no la mandó
  const fmt = (n) => Number(n).toLocaleString("es-MX");
  const buildLabel = (min, max) => {
    if (min == null && max == null) return "";
    if (min != null && max != null) return `${fmt(min)} a ${fmt(max)} m²`;
    if (min != null) return `${fmt(min)} m²`;
    if (max != null) return `${fmt(max)} m²`;
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (errs.length) return alert(`Faltan o son inválidos: ${errs.join(", ")}`);

    const addrEs = String(form.address || "").trim();
    const normAddrEs = String(form.normalizedAddress || "").trim();

    // ✅ Lógica metrajes: si hay rango usamos min/max/label y anulamos el número
    const useBuiltRange =
      form.builtAreaMin != null ||
      form.builtAreaMax != null ||
      (form.builtAreaLabel && form.builtAreaLabel.trim());
    const useAreaRange =
      form.areaMin != null ||
      form.areaMax != null ||
      (form.areaLabel && form.areaLabel.trim());

    const payload = {
      title: form.title.trim(),
      description: form.description?.trim() || "",
      operation: form.operation,
      priceUnit: form.operation === "Hospedaje" ? form.priceUnit : null,
      category: form.category,
      price: Number(form.price),

      // ====== METRAJES (solo Venta/Renta) ======
      builtArea: form.operation !== "Hospedaje" && !useBuiltRange && form.builtArea != null
        ? Number(form.builtArea)
        : null,
      builtAreaMin: form.operation !== "Hospedaje" && useBuiltRange
        ? (form.builtAreaMin != null ? Number(form.builtAreaMin) : null)
        : null,
      builtAreaMax: form.operation !== "Hospedaje" && useBuiltRange
        ? (form.builtAreaMax != null ? Number(form.builtAreaMax) : null)
        : null,
      builtAreaLabel: form.operation !== "Hospedaje" && useBuiltRange
        ? (form.builtAreaLabel?.trim() || buildLabel(form.builtAreaMin, form.builtAreaMax))
        : "",

      area: form.operation !== "Hospedaje" && !useAreaRange && form.area != null
        ? Number(form.area)
        : null,
      areaMin: form.operation !== "Hospedaje" && useAreaRange
        ? (form.areaMin != null ? Number(form.areaMin) : null)
        : null,
      areaMax: form.operation !== "Hospedaje" && useAreaRange
        ? (form.areaMax != null ? Number(form.areaMax) : null)
        : null,
      areaLabel: form.operation !== "Hospedaje" && useAreaRange
        ? (form.areaLabel?.trim() || buildLabel(form.areaMin, form.areaMax))
        : "",

      // 👉 Dirección como i18n, MISMO valor en es/en (sin traducir)
      address: addrEs ? { es: addrEs, en: addrEs } : null,
      // 👉 normalizedAddress también se guarda igual en es/en
      normalizedAddress: normAddrEs ? { es: normAddrEs, en: normAddrEs } : null,
      placeId: form.placeId || null,
      location: form.location || null,
      petFriendly: !!form.petFriendly,
      images: form.images || [],
      dynamic: {
        ...(form.dynamic || {}),
        ...(form.operation === "Hospedaje"
          ? {
            hospedaje: {
              title: form.hospTitle?.trim() || "",
              guests: form.hospGuests != null ? Number(form.hospGuests) : null,
              rooms: form.hospRooms != null ? Number(form.hospRooms) : null,
              beds: form.hospBeds != null ? Number(form.hospBeds) : null,
              bathrooms: form.hospBathrooms != null ? Number(form.hospBathrooms) : null,
            },
          }
          : {}),
      },
      updatedAt: serverTimestamp(),
    };

    if (initial?.id) {
      await updateDoc(doc(db, "properties", initial.id), payload);
      onSaved?.({ id: initial.id, ...payload, createdAt: initial.createdAt });
    } else {
      const ref = await addDoc(collection(db, "properties"), {
        ...payload,
        ownerUid: ownerUid || null,
        createdAt: serverTimestamp(),
      });
      onSaved?.({ id: ref.id, ...payload, ownerUid });
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <PropertyFormCore form={form} set={set} setDyn={setDyn} />

      <PropertyMapSection
        address={form.address}
        normalizedAddress={form.normalizedAddress}
        placeId={form.placeId}
        location={form.location}
        mapId={import.meta.env.VITE_GMAPS_MAP_ID || ""}
        setAddress={(v) => set("address", v)}
        setNormalizedAddress={(v) => set("normalizedAddress", v)}
        setPlaceId={(v) => set("placeId", v)}
        setLocation={(v) => set("location", v)}
      />

      <PropertyImagesSection images={form.images} onChange={(imgs) => set("images", imgs)} />

      <div className="flex items-center justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-brand-fog px-4 py-2 text-sm font-semibold hover:bg-gray-50">
          Cancelar
        </button>
        <button type="submit" className="rounded-lg bg-brand-primary px-5 py-2 text-sm font-heading font-bold text-white hover:opacity-90">
          Guardar propiedad
        </button>
      </div>
    </form>
  );
}

/* ======================= LISTA MOBILE (tarjetas) ======================= */
function MobilePropertiesList({ items, onEdit, onAskDelete, onRegenI18n, ownerNames, busyId }) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-brand-fog bg-white p-4 text-sm text-[#475569]">
        Aún no tienes propiedades. Crea la primera con “Nueva propiedad”.
      </div>
    );
  }

  const fmtPrice = (n) =>
    Number(n || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

  return (
    <div className="grid gap-3">
      {items.map((p) => {
        const status = getI18nStatus(p);
        const hasTranslation =
          hasI18nPair(p.title) &&
          hasI18nPair(p.description) &&
          (!dynamicNeedsI18n(p));
        const label = busyId === p.id ? "Traduciendo…" : "Traducir";
        const btnClasses =
          busyId === p.id
            ? "opacity-60 cursor-not-allowed bg-gray-100 text-gray-600"
            : "bg-amber-50 text-amber-700 hover:bg-amber-100";

        return (
          <div key={p.id} className="rounded-xl border border-brand-fog bg-white p-4 shadow-sm">
            <div className="mb-1 text-sm text-[#64748b]">
              {p.category} • {p.operation}
              {p.operation === "Hospedaje" && p.priceUnit ? ` (${p.priceUnit})` : ""}
            </div>
            <div className="text-base font-semibold text-[#0f172a]">
              {i18nText(p.title, "es")}
            </div>
            <div className="mt-1 text-sm text-[#0f172a]">{fmtPrice(p.price)}</div>
            {i18nText(p.address, "es") && (
              <div className="mt-1 text-xs text-[#64748b]">{i18nText(p.address, "es")}</div>
            )}
            <div className="mt-2 text-xs text-[#64748b]">
              Creada por:{" "}
              <span className="text-[#0f172a]">
                {p.ownerUid ? ownerNames[p.ownerUid] || MDASH : MDASH}
              </span>
              {" • "}
              <span className="text-[#0f172a]">{timeSince(p.createdAt)}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onEdit(p)}
                className="rounded border border-brand-fog px-3 py-1.5 text-xs hover:bg-gray-50"
              >
                Editar
              </button>
              <button
                onClick={() => onAskDelete(p)}
                className="rounded bg-red-50 px-3 py-1.5 text-xs text-red-600 hover:bg-red-100"
              >
                Borrar
              </button>
              <button
                onClick={() => onRegenI18n(p, { status })}
                disabled={busyId === p.id}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${btnClasses}`}
                title={
                  hasTranslation
                    ? "Las traducciones están al día."
                    : "Generar o actualizar traducción automática."
                }
              >
                {label}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ======================= TABLA DESKTOP (sin cambios) ======================= */
function PropertiesTable({ items, onEdit, onAskDelete, onRegenI18n, ownerNames, busyId }) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-brand-fog bg-white p-6 text-sm text-[#475569]">
        Aún no tienes propiedades. Crea la primera con “Nueva propiedad”.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-brand-fog bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-[#f8fafc] text-[#0f172a]">
          <tr>
            <th className="px-4 py-3">Título</th>
            <th className="px-4 py-3">Operación</th>
            <th className="px-4 py-3">Categoría</th>
            <th className="px-4 py-3">Precio</th>
            <th className="px-4 py-3">Creada por</th>
            <th className="px-4 py-3">Antigüedad</th>
            <th className="px-4 py-3">Dirección</th>
            <th className="w-56 px-4 py-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => {
            const status = getI18nStatus(p); // "missing" | "stale" | "ok"

            // Determina si el documento ya tiene traducción válida (en y es)
            const hasTranslation =
              hasI18nPair(p.title) &&
              hasI18nPair(p.description) &&
              (!dynamicNeedsI18n(p));

            const label = busyId === p.id ? "Traduciendo…" : "Traducir";
            const btnClasses =
              busyId === p.id
                ? "opacity-60 cursor-not-allowed bg-gray-100 text-gray-600"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100";

            return (
              <tr key={p.id} className="border-t border-brand-fog">
                <td className="px-4 py-3">{i18nText(p.title, "es")}</td>
                <td className="px-4 py-3">
                  {p.operation}
                  {p.operation === "Hospedaje" && p.priceUnit ? ` (${p.priceUnit})` : ""}
                </td>
                <td className="px-4 py-3">{p.category}</td>
                <td className="px-4 py-3">
                  {Number(p.price || 0).toLocaleString("es-MX", {
                    style: "currency",
                    currency: "MXN",
                  })}
                </td>
                <td className="px-4 py-3">
                  {p.ownerUid ? ownerNames[p.ownerUid] || MDASH : MDASH}
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  {timeSince(p.createdAt)}
                </td>
                <td className="max-w-[320px] truncate px-4 py-3">
                  {i18nText(p.address, "es")}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => onEdit(p)}
                      className="rounded border border-brand-fog px-2 py-1 text-xs hover:bg-gray-50"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => onAskDelete(p)}
                      className="rounded bg-red-50 px-2 py-1 text-xs text-red-600 hover:bg-red-100"
                    >
                      Borrar
                    </button>
                    <button
                      onClick={() => onRegenI18n(p, { status })}
                      disabled={busyId === p.id}
                      className={`rounded px-2 py-1 text-xs font-medium transition-colors ${btnClasses}`}
                      title={
                        hasTranslation
                          ? "Las traducciones están al día."
                          : "Generar o actualizar traducción automática."
                      }
                    >
                      {label}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ================================ PÁGINA ================================ */
export default function Properties() {
  const { user, userDoc, role } = useAuth();

  const [items, setItems] = useState([]);
  const [ownerNames, setOwnerNames] = useState({});
  const [mode, setMode] = useState("list");
  const [editing, setEditing] = useState(null);

  const [toDelete, setToDelete] = useState(null);
  const askDelete = (p) => setToDelete(p);
  const cancelDelete = () => setToDelete(null);

  const reload = async () => {
    const rows = await loadPropsByRole({ user, role, userDoc });
    setItems(rows);
  };

  useEffect(() => {
    if (!user) return;
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, role, userDoc?.allowedPropertyIds?.length]);

  useEffect(() => {
    const uids = items.map((p) => p.ownerUid).filter(Boolean);
    if (!uids.length) return;
    (async () => {
      const map = await loadOwnerNames(uids);
      setOwnerNames((prev) => ({ ...prev, ...map }));
    })();
  }, [items]);

  const openNew = () => { setEditing(null); setMode("form"); };
  const openEdit = (p) => { setEditing(p); setMode("form"); };
  const onSaved = async () => { await reload(); setMode("list"); };

  const confirmDelete = async () => {
    if (!toDelete) return;
    await Promise.all((toDelete.images || []).map((img) => deleteImagePath(img.storagePath)));
    await deleteDoc(doc(db, "properties", toDelete.id));
    setToDelete(null);
    await reload();
  };

  // 🔁 Regenerar i18n
  const [busyId, setBusyId] = useState(null);
  const onRegenI18n = async (p, { status } = {}) => {
    try {
      setBusyId(p.id);
      const call = httpsCallable(functions, "i18nRegenerateProperty");
      const res = await call({
        id: p.id,
        force: status !== "ok",
        translateDynamicTextOnly: true,
        copyAddressAsIs: true,
      });

      // ✅ Fallback cliente
      const ref = doc(db, "properties", p.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const d = snap.data() || {};
        const updates = {};

        const addr = d.address;
        if (typeof addr === "string") {
          updates.address = { es: addr, en: addr };
        } else if (addr && (addr.es !== addr.en)) {
          const es = addr.es ?? addr.en ?? "";
          updates.address = { es, en: es };
        }

        const naddr = d.normalizedAddress;
        if (typeof naddr === "string") {
          updates.normalizedAddress = { es: naddr, en: naddr };
        } else if (naddr && (naddr.es !== naddr.en)) {
          const esn = naddr.es ?? naddr.en ?? "";
          updates.normalizedAddress = { es: esn, en: esn };
        }

        updates.i18nUpdatedAt = serverTimestamp();

        if (Object.keys(updates).length) {
          await updateDoc(ref, updates);
        }
      }

      const patched = Array.isArray(res?.data?.patched) ? res.data.patched : [];
      if (patched.length > 0) {
        alert(`Se regeneró correctamente: ${patched.join(", ")}`);
      } else {
        alert("Sin cambios: las traducciones ya estaban al día.");
      }

      await reload();
      setItems((prev) =>
        prev.map((it) =>
          it.id === p.id
            ? { ...it, i18nUpdatedAt: new Date(), title: p.title, description: p.description }
            : it
        )
      );
    } catch (e) {
      console.error(e);
      alert("No se pudo regenerar i18n. Intenta más tarde.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#0f172a]">Propiedades</h2>
          <p className="mt-1 text-sm text-[#475569]">
            {role === "admin" && "Puedes crear/editar/listar todas las propiedades."}
            {role === "user" && "Puedes crear/editar/listar solo tus propiedades."}
            {role === "visitor" && "Puedes ver/editar/borrar solo las propiedades asignadas por un administrador."}
          </p>
        </div>

        {/* Botón escritorio (igual que antes) */}
        {mode === "list" && (
          <button
            onClick={openNew}
            className="hidden lg:inline-flex rounded-lg bg-brand-primary px-4 py-2 text-sm font-heading font-bold text-white shadow hover:opacity-90"
          >
            Nueva propiedad
          </button>
        )}
      </div>

      {/* Botón móvil fijo arriba del listado */}
      {mode === "list" && (
        <div className="lg:hidden">
          <button
            onClick={openNew}
            className="mb-3 w-full rounded-lg bg-brand-primary px-4 py-2 text-sm font-heading font-bold text-white shadow hover:opacity-90"
          >
            Nueva propiedad
          </button>
        </div>
      )}

      {/* LISTA / FORM */}
      {mode === "list" ? (
        <>
          {/* Mobile cards */}
          <div className="lg:hidden">
            <MobilePropertiesList
              items={items}
              ownerNames={ownerNames}
              onEdit={openEdit}
              onAskDelete={(p) => {
                setToDelete(p);
                setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
              }}
              onRegenI18n={onRegenI18n}
              busyId={busyId}
            />
          </div>

          {/* Desktop table (sin cambios) */}
          <div className="hidden lg:block">
            <PropertiesTable
              items={items}
              ownerNames={ownerNames}
              onEdit={openEdit}
              onAskDelete={(p) => setToDelete(p)}
              onRegenI18n={onRegenI18n}
              busyId={busyId}
            />
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-brand-fog bg-white p-4 sm:p-6">
          <PropertyForm initial={editing} ownerUid={user?.uid || null} onCancel={() => setMode("list")} onSaved={onSaved} />
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Borrar propiedad"
        message={toDelete ? `¿Borrar “${i18nText(toDelete.title)}”? Esta acción no se puede deshacer.` : ""}
        confirmText="Borrar"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}