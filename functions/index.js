/* ======================= IMPORTS GENERALES ======================= */
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");
const axios = require("axios");
const crypto = require("crypto");
const { v2: { Translate } } = require("@google-cloud/translate");

admin.initializeApp();
const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;

/* ======================== Plantillas (Handlebars) ======================== */
const TPL_DIR = path.join(__dirname, "templates");
const tplCache = new Map();

function compileTemplate(fileName) {
  const abs = path.join(TPL_DIR, fileName);
  if (tplCache.has(abs)) return tplCache.get(abs);
  const src = fs.readFileSync(abs, "utf8");
  const tpl = Handlebars.compile(src, { noEscape: true });
  tplCache.set(abs, tpl);
  return tpl;
}

function tryRender(fileName, data) {
  try {
    const tpl = compileTemplate(fileName);
    return tpl(data);
  } catch {
    return null;
  }
}

/* ============================= Seguridad ================================= */
function assertAdmin(context) {
  const role = context?.auth?.token?.role;
  if (!context?.auth || role !== "admin") {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Solo administradores pueden usar esta función."
    );
  }
}

/* =========================== Auth onCreate =============================== */
exports.onUserCreated = functions.auth.user().onCreate(async (user) => {
  const { uid, email, displayName } = user;
  const docRef = db.collection("users").doc(uid);

  let role = "user";
  try {
    const u = await admin.auth().getUser(uid);
    const claimRole = u.customClaims?.role;
    if (claimRole) role = String(claimRole);
  } catch {}

  await docRef.set(
    {
      email: email || null,
      displayName: displayName || null,
      role,
      createdAt: FieldValue.serverTimestamp(),
      lastLoginAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
});

/* ===================== Callables de administración de usuarios ===================== */
exports.createAuthUser = functions.https.onCall(async (data, context) => {
  assertAdmin(context);
  const str = (v) => (typeof v === "string" ? v : "");
  const email = str(data?.email).trim();
  const password = str(data?.password);
  const displayName = str(data?.displayName).trim();
  const role = str(data?.role || "user");

  if (!email || !password) {
    throw new functions.https.HttpsError("invalid-argument", "Faltan email o password.");
  }
  if (!["admin", "user"].includes(role)) {
    throw new functions.https.HttpsError("invalid-argument", "Rol inválido.");
  }

  const u = await admin.auth().createUser({ email, password, displayName });
  await admin.auth().setCustomUserClaims(u.uid, { role });

  await db.collection("users").doc(u.uid).set(
    {
      email,
      displayName: displayName || null,
      role,
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true, uid: u.uid };
});

exports.setUserRole = functions.https.onCall(async (data, context) => {
  assertAdmin(context);
  const uid = String(data?.uid || "");
  const role = String(data?.role || "");
  if (!uid) throw new functions.https.HttpsError("invalid-argument", "Falta uid.");
  if (!["admin", "user"].includes(role)) {
    throw new functions.https.HttpsError("invalid-argument", "Rol inválido.");
  }

  await admin.auth().setCustomUserClaims(uid, { role });
  await db.collection("users").doc(uid).set({ role }, { merge: true });
  return { ok: true };
});

exports.deleteAuthUser = functions.https.onCall(async (data, context) => {
  assertAdmin(context);
  const uid = String(data?.uid || "");
  if (!uid) throw new functions.https.HttpsError("invalid-argument", "Falta uid.");
  await admin.auth().deleteUser(uid);
  await db.collection("users").doc(uid).delete().catch(() => {});
  return { ok: true };
});

/* ============================ submitLead ================================= */
exports.submitLead = functions.https.onCall(async (data) => {
  const str = (v) => (typeof v === "string" ? v : "");
  const trimOrNull = (v) => {
    const s = str(v).trim();
    return s ? s : null;
  };
  const onlyDigits = (v) => str(v).replace(/\D+/g, "");
  const pickText = (v) => (typeof v === "string" ? v : (v?.es || v?.en || ""));

  const name = trimOrNull(data?.name);
  const email = trimOrNull(data?.email);
  const phone = trimOrNull(data?.phone);
  const phone_e164_in = trimOrNull(data?.phone_e164);
  const propertyId = trimOrNull(data?.propertyId);

  if (!email || !propertyId)
    throw new functions.https.HttpsError("invalid-argument", "Faltan email o propertyId.");

  const propSnap = await db.collection("properties").doc(propertyId).get();
  if (!propSnap.exists)
    throw new functions.https.HttpsError("not-found", "Propiedad no encontrada.");
  const prop = propSnap.data() || {};
  const ownerUid = prop.ownerUid || null;

  const propertyTitle = data?.propertyTitle || prop.title || prop.address || propertyId;
  const heroUrl =
    (Array.isArray(prop.media) && prop.media[0]?.url) ||
    (Array.isArray(prop.images) && (prop.images[0]?.url || prop.images[0])) ||
    "";

  const canonicalUrl = `${(prop.siteBaseUrl || "https://ety-properties.com").replace(
    /\/+$/,
    ""
  )}/property/${propertyId}`;

  // ✅ Nuevo arreglo de correos administrativos
  const ADMIN_EMAILS = [
    "yetyproperties@gmail.com",
    "hetyproperties@gmail.com",
    "tetyproperties@gmail.com",
    "no.reply.etyproperties@gmail.com",
  ];

  let recipient = ADMIN_EMAILS;
  if (ownerUid) {
    try {
      const owner = await admin.auth().getUser(ownerUid);
      const role = owner?.customClaims?.role || null;
      if (role === "user" && owner.email) recipient = [owner.email];
    } catch {}
  }

  const e164 =
    (phone_e164_in && phone_e164_in.startsWith("+"))
      ? phone_e164_in.replace(/\s+/g, "")
      : (onlyDigits(phone) ? `+52${onlyDigits(phone)}` : null);

  const waNumber = e164
    ? e164.replace(/^\+/, "")
    : (onlyDigits(phone) ? `52${onlyDigits(phone)}` : null);

  const waLink = waNumber ? `https://wa.me/${waNumber}` : null;

  const leadRef = await db.collection("leads").add({
    name: name || null,
    email,
    phone: phone || null,
    phone_e164: e164 || null,
    propertyId,
    propertyTitle,
    ownerUid: ownerUid || null,
    createdAt: FieldValue.serverTimestamp(),
  });

  const brand = {
    name: "ETY Properties",
    emailFrom: "no.reply.etyproperties@gmail.com",
    logoUrl: "https://ety-properties.com/Logotipo-Horizontal-Beige.png",
    siteUrl: "https://ety-properties.com",
  };

  const addressText =
    pickText(prop.address) ||
    pickText(prop.normalizedAddress) ||
    "";

  const vm = {
    brand,
    brandLogoUrl: brand.logoUrl,
    property: {
      title: propertyTitle,
      address: addressText,
      heroUrl,
      url: canonicalUrl,
    },
    lead: {
      name,
      email,
      phone,
      phone_e164: e164,
      wa_link: waLink,
    },
    year: new Date().getFullYear(),
  };

  const agentHtml = tryRender("lead-internal.html", vm);
  const confirmHtml = tryRender("lead-confirm.html", vm);

  await db.collection("mail").add({
    to: recipient,
    replyTo: email,
    message: {
      subject: `Nuevo lead: ${propertyTitle}`,
      text: `Lead para ${propertyTitle}\n${email}\n${phone || ""}${e164 ? `\n${e164}` : ""}`,
      html: agentHtml,
    },
    createdAt: FieldValue.serverTimestamp(),
  });

  await db.collection("mail").add({
    to: [email],
    message: {
      subject: `Gracias por tu interés en ${propertyTitle}`,
      text: `En breve un asesor te contactará.`,
      html: confirmHtml,
    },
    createdAt: FieldValue.serverTimestamp(),
  });

  return { ok: true, leadId: leadRef.id, to: recipient, wa_link: waLink, phone_e164: e164 };
});

/* ==================== i18n (cache + proveedores: Google o Libre) ==================== */
const I18N_PROVIDER =
  process.env.I18N_PROVIDER ||
  functions.config()?.i18n?.provider ||
  "google"; // "google" | "libre"

const LIBRE_URL =
  process.env.LIBRETRANSLATE_URL ||
  functions.config()?.i18n?.libre_url ||
  "https://libretranslate.com";
const LIBRE_API_KEY =
  process.env.LIBRETRANSLATE_API_KEY || functions.config()?.i18n?.libre_key || "";

const CACHE_COL = "i18n_cache";
function hashKey(text, source, target) {
  const h = crypto.createHash("sha256");
  h.update(`${source}|${target}|${text}`);
  return h.digest("hex");
}
async function getCached(text, source, target) {
  const id = hashKey(text, source, target);
  const snap = await db.collection(CACHE_COL).doc(id).get();
  return snap.exists ? snap.data()?.translation : null;
}
async function setCached(text, source, target, translation) {
  const id = hashKey(text, source, target);
  await db.collection(CACHE_COL).doc(id).set(
    {
      source,
      target,
      original: text,
      translation,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

const gTranslate = new Translate(); // credenciales implícitas del proyecto

async function translateViaGoogle(text, source = "es", target = "en") {
  const [translation] = await gTranslate.translate(text, { from: source, to: target });
  return translation || "";
}
async function translateViaLibre(text, source = "es", target = "en") {
  const body = { q: text, source, target, format: "text" };
  if (LIBRE_API_KEY) body.api_key = LIBRE_API_KEY;
  const { data } = await axios.post(`${LIBRE_URL}/translate`, body, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });
  return data?.translatedText || "";
}
async function translateWithCache(text, source = "es", target = "en") {
  if (!text || typeof text !== "string") return "";
  const hit = await getCached(text, source, target);
  if (hit) return hit;

  const out = I18N_PROVIDER === "libre"
    ? await translateViaLibre(text, source, target)
    : await translateViaGoogle(text, source, target);

  await setCached(text, source, target, out || text);
  return out || text;
}

exports.i18nTranslateText = functions.https.onCall(async (data) => {
  const text = String(data?.text || "");
  const source = String(data?.source || "es");
  const target = String(data?.target || "en");
  if (!text) return { ok: false, error: "empty-text" };
  const translated = await translateWithCache(text, source, target);
  return { ok: true, translated };
});

/* ==================== i18n: Callables de operación ==================== */
// Regenerar i18n de **una** propiedad (admin) — con soporte de "force"
exports.i18nRegenerateProperty = functions.https.onCall(async (data, context) => {
  assertAdmin(context);
  const id = String(data?.id || "");
  const force = !!data?.force; // 👈 permite retraducir aunque ya exista {en}
  if (!id) throw new functions.https.HttpsError("invalid-argument", "Falta id.");

  const snap = await db.collection("properties").doc(id).get();
  if (!snap.exists) throw new functions.https.HttpsError("not-found", "No existe la propiedad.");
  const p = snap.data() || {};
  const patch = {};

  async function ensure(val, path) {
    if (val == null) return;
    let esText = "";
    if (typeof val === "string") {
      esText = val;
    } else if (typeof val === "object") {
      esText = val.es || val.en || "";
      if (!force && val.en) return; // si no forzamos y ya hay en, no hacemos nada
    }
    if (!esText) return;

    const en = await translateWithCache(esText, "es", "en");
    patch[path] = { es: esText, en };
  }

  await ensure(p.title, "title");
  await ensure(p.description, "description");
  await ensure(p.address || p.normalizedAddress, "address");
  if (p?.dynamic?.hospedaje?.title) {
    await ensure(p.dynamic.hospedaje.title, "dynamic.hospedaje.title");
  }

  if (Object.keys(patch).length) {
    await snap.ref.set(patch, { merge: true });
  }
  return { ok: true, patched: Object.keys(patch) };
});

// Backfill i18n de **hasta N** propiedades (admin)
exports.i18nBackfillOnce = functions.https.onCall(async (data, context) => {
  assertAdmin(context);
  const limit = Math.max(1, Math.min(100, Number(data?.limit || 40)));

  let q = db.collection("properties").limit(limit);
  try {
    q = db.collection("properties").orderBy("updatedAt", "desc").limit(limit);
  } catch (_) {}

  const snap = await q.get();
  if (snap.empty) return { ok: true, updated: 0 };

  async function ensure(val) {
    if (val == null) return null;
    if (typeof val === "object" && (val.es || val.en)) return null;
    const esText = typeof val === "string" ? val : (val?.es || val?.en || "");
    if (!esText) return null;
    const en = await translateWithCache(esText, "es", "en");
    return { es: esText, en };
  }

  let updated = 0;
  const writes = [];

  for (const d of snap.docs) {
    const p = d.data() || {};
    const patch = {};

    const t = await ensure(p.title); if (t) patch["title"] = t;
    const desc = await ensure(p.description); if (desc) patch["description"] = desc;
    const addr = await ensure(p.address || p.normalizedAddress); if (addr) patch["address"] = addr;

    if (p?.dynamic?.hospedaje?.title) {
      const ht = await ensure(p.dynamic.hospedaje.title);
      if (ht) patch["dynamic.hospedaje.title"] = ht;
    }

    if (Object.keys(patch).length) {
      writes.push(
        d.ref.set(patch, { merge: true }).then(() => { updated++; })
      );
    }
  }

  if (writes.length) await Promise.allSettled(writes);
  return { ok: true, updated };
});