// src/lib/analytics.js
import {
  doc, setDoc, runTransaction, serverTimestamp, addDoc, collection,
} from "firebase/firestore";

/** Marca una vista de propiedad (con de-dupe por día en localStorage). */
export async function trackPropertyView(db, { id, title, address }) {
  if (!id) return;

  // de-dupe por día
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const key = `pv:${id}:${today}`;
  if (localStorage.getItem(key)) return;
  localStorage.setItem(key, "1");

  const ref = doc(db, "analytics_properties", id);

  // Transacción: incrementa totales y por día
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists() ? snap.data() : {};
    const viewsTotal = (data.viewsTotal || 0) + 1;
    const viewsByDay = { ...(data.viewsByDay || {}) };
    viewsByDay[today] = (viewsByDay[today] || 0) + 1;

    tx.set(
      ref,
      {
        title: title || data.title || "",
        address: address || data.address || "",
        createdAt: data.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
        viewsTotal,
        viewsByDay,
      },
      { merge: true }
    );
  });
}

/** Registra un lead y acumula contador en la analítica de la propiedad. */
export async function logLead(db, { propertyId, propertyTitle, name, email, phone }) {
  const leadsCol = collection(db, "leads");
  await addDoc(leadsCol, {
    propertyId,
    propertyTitle: propertyTitle || "",
    name: name || "",
    email: email || "",
    phone: phone || "",
    createdAt: serverTimestamp(),
  });

  // Suma contador en la analítica de esa propiedad
  const ref = doc(db, "analytics_properties", propertyId);
  await setDoc(
    ref,
    { leadsTotal: 1, updatedAt: serverTimestamp() },
    { merge: true }
  );
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists() ? snap.data() : {};
    tx.set(ref, { leadsTotal: (data.leadsTotal || 0) + 1, updatedAt: serverTimestamp() }, { merge: true });
  });
}