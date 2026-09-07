// src/components/PriceContactCard.jsx
import React, { useMemo, useState } from "react";
import { HiOutlineMail } from "react-icons/hi";
import { useLang } from "../context/LangContext.jsx"; // 🌐 idioma

/** Países soportados (solo usamos flag + dial en el UI) */
const COUNTRIES = {
  MX: { name: "México", dial: "52", flag: "🇲🇽", groups: [2, 4, 4], nationalMax: 10 },
  US: { name: "Estados Unidos", dial: "1", flag: "🇺🇸", groups: [3, 3, 4], nationalMax: 10 },
  CA: { name: "Canadá", dial: "1", flag: "🇨🇦", groups: [3, 3, 4], nationalMax: 10 },
  ES: { name: "España", dial: "34", flag: "🇪🇸", groups: [3, 3, 3], nationalMax: 9 },
  AR: { name: "Argentina", dial: "54", flag: "🇦🇷", groups: [2, 4, 4], nationalMax: 10 },
  CO: { name: "Colombia", dial: "57", flag: "🇨🇴", groups: [3, 3, 4], nationalMax: 10 },
};

const DEFAULT_COUNTRY = "MX";
const PRIMARY_BTN =
  "bg-[#003C56] hover:bg-[#003C56]/90 focus-visible:outline-[#003C56] focus-visible:ring-[#003C56]/30";

/* ======== i18n helpers ======== */
const useT = () => {
  const { lang } = useLang();
  const t = (es, en) => (lang === "en" ? en : es);
  return { t, lang };
};

function formatNational(digits, groups) {
  let out = []; let idx = 0;
  for (const g of groups) { if (idx >= digits.length) break; out.push(digits.slice(idx, idx + g)); idx += g; }
  if (idx < digits.length) out.push(digits.slice(idx));
  return out.filter(Boolean).join(" ");
}

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

function opLabelLocalized(op, t) {
  const v = String(op || "").toLowerCase();
  if (v === "venta") return t("Venta", "For sale");
  if (v === "renta") return t("Renta", "For rent");
  if (v === "compra/renta") return t("Compra/Renta", "Buy/Rent");
  if (v === "hospedaje") return t("Hospedaje", "Accommodation");
  return String(op || t("Disponible", "Available"));
}

export default function PriceContactCard({ operation, priceText, onSubmit, propertyTitle }) {
  const { t } = useT();
  const [showModal, setShowModal] = useState(false);
  const [sending, setSending] = useState(false);

  // Formulario
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const meta = useMemo(() => COUNTRIES[country], [country]);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const op = String(operation || "").toLowerCase();
  const badgeClass =
    op === "hospedaje" ? "bg-[#E6E5E5] text-gray-800"
      : op === "renta" ? "bg-[#F2E6DA] text-gray-800"
        : op === "venta" ? "bg-[#003C56] text-white"
          : "bg-gray-200 text-gray-800";

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      const onlyDigits = value.replace(/\D+/g, "").slice(0, meta.nationalMax);
      setForm((prev) => ({ ...prev, phone: formatNational(onlyDigits, meta.groups) }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCountryChange = (e) => {
    const next = e.target.value;
    const nextMeta = COUNTRIES[next];
    const digits = form.phone.replace(/\D+/g, "").slice(0, nextMeta.nationalMax);
    setCountry(next);
    setForm((prev) => ({ ...prev, phone: formatNational(digits, nextMeta.groups) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(form.email)) {
      alert(t("Por favor ingresa un correo válido.", "Please enter a valid email."));
      return;
    }

    // Digitos nacionales + armado E.164 y wa.me sin "+"
    const nationalDigits = form.phone.replace(/\D+/g, "");
    const e164Plain = nationalDigits ? `${meta.dial}${nationalDigits}` : ""; // 52 + 10 dígitos, p.ej.
    const phone_e164 = e164Plain ? `+${e164Plain}` : "";                     // +5255...
    const wa_number = e164Plain;                                             // 5255...
    const wa_link = wa_number ? `https://wa.me/${wa_number}` : "";           // https://wa.me/5255...

    const payload = {
      name: form.name,
      email: String(form.email).trim(),
      phone: form.phone,          // como lo escribió (formateado)
      phone_e164,                 // estándar con "+"
      wa_number,                  // solo dígitos, sin "+"
      wa_link,                    // link listo para usar
      phone_country: country,
      priceText,
      propertyTitle,
    };

    setSending(true);
    try {
      if (typeof onSubmit === "function") await onSubmit(payload);
      alert(t("¡Listo! Te enviamos un correo de confirmación.", "Done! We sent you a confirmation email."));
      setShowModal(false);
      setForm({ name: "", email: "", phone: "" });
      setCountry(DEFAULT_COUNTRY);
    } catch (err) {
      console.error(err);
      alert(t("No pudimos enviar el correo. Intenta más tarde.", "We couldn’t send your message. Please try again later."));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="relative z-30 rounded-xl bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <p className="text-3xl font-heading font-bold text-gray-900">{priceText}</p>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${badgeClass}`}>
            {opLabelLocalized(operation, t)}
          </span>
        </div>

        <div className="mt-6">
          <button
            onClick={() => setShowModal(true)}
            className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg text-base font-heading font-bold text-white shadow-md transition ${PRIMARY_BTN}`}
          >
            <HiOutlineMail className="h-5 w-5" />
            {t("Contactar agente", "Contact agent")}
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-heading font-bold text-gray-800">
              {t("Contactar agente", "Contact agent")}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("Nombre completo", "Full name")}
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  disabled={sending}
                  className="w-full rounded-lg border px-4 py-2 text-gray-900 outline-none focus:border-[#003C56] focus:ring-2 focus:ring-[#003C56]/30 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("Correo electrónico", "Email")}
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  disabled={sending}
                  className="w-full rounded-lg border px-4 py-2 text-gray-900 outline-none focus:border-[#003C56] focus:ring-2 focus:ring-[#003C56]/30 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("Teléfono", "Phone")}
                </label>
                <div className="flex gap-2">
                  <div className="w-[7.5rem]">
                    <select
                      value={country}
                      onChange={handleCountryChange}
                      disabled={sending}
                      className="w-full truncate rounded-lg border px-2 py-2 text-gray-900 outline-none focus:border-[#003C56] focus:ring-2 focus:ring-[#003C56]/30 disabled:opacity-60"
                      aria-label={t("Código de país", "Country code")}
                    >
                      {Object.entries(COUNTRIES).map(([code, c]) => (
                        <option key={code} value={code}>
                          {c.flag} +{c.dial}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center rounded-lg border focus-within:border-[#003C56] focus-within:ring-2 focus-within:ring-[#003C56]/30">
                      <span className="px-3 text-gray-500 select-none">+{meta.dial}</span>
                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        required
                        disabled={sending}
                        inputMode="numeric"
                        placeholder={formatNational("".padEnd(meta.nationalMax, "0"), meta.groups)}
                        className="w-full rounded-r-lg px-3 py-2 text-gray-900 outline-none disabled:opacity-60"
                        aria-label={t("Número nacional", "National number")}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={sending}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                >
                  {t("Cancelar", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className={`rounded-lg px-4 py-2 text-sm font-heading font-bold text-white disabled:opacity-60 ${PRIMARY_BTN}`}
                >
                  {sending ? t("Enviando...", "Sending...") : t("Enviar", "Send")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}