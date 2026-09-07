// src/utils/safeUUID.js
export function safeUUID() {
  const c = globalThis.crypto || window.crypto;

  // 1. Si el navegador soporta crypto.randomUUID, úsalo
  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID();
  }

  // 2. Fallback con getRandomValues para generar un UUID v4 válido
  if (c && typeof c.getRandomValues === "function") {
    const buf = new Uint8Array(16);
    c.getRandomValues(buf);
    buf[6] = (buf[6] & 0x0f) | 0x40; // version 4
    buf[8] = (buf[8] & 0x3f) | 0x80; // variant
    const hex = [...buf].map(b => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  }

  // 3. Último recurso: timestamp + random (no UUID formal, pero único)
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}