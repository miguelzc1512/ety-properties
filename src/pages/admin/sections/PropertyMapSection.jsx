import React from "react";
import MapPinPicker from "../../../components/MapPinPicker.jsx";

/* ───────── Utilidad: leer URLs de Google Maps ───────── */
function parseGoogleMapsUrl(raw) {
  try {
    const url = new URL(raw.trim());
    const out = { placeId: null, location: null };
    const pid = url.searchParams.get("place_id");
    if (pid) out.placeId = pid;

    const at = url.pathname.split("@")[1];
    if (at) {
      const [latS, lngS] = at.split(",");
      const lat = parseFloat(latS);
      const lng = parseFloat(lngS);
      if (Number.isFinite(lat) && Number.isFinite(lng)) out.location = { lat, lng };
    }

    if (!out.location) {
      const q = url.searchParams.get("q");
      if (q) {
        const parts = decodeURIComponent(q).split(",");
        if (parts.length >= 2) {
          const lat = parseFloat(parts[0]);
          const lng = parseFloat(parts[1]);
          if (Number.isFinite(lat) && Number.isFinite(lng)) out.location = { lat, lng };
        }
      }
    }
    return out;
  } catch {
    return { placeId: null, location: null };
  }
}

/* ───────── Construir dirección desde campos ───────── */
function buildAddressString({ street, number, neighborhood, city, stateStr, postalCode, country }) {
  const parts = [
    [street, number].filter(Boolean).join(" ").trim(),
    neighborhood,
    city,
    stateStr,
    postalCode,
    country || "México",
  ].filter(Boolean);
  return parts.join(", ");
}

/* ───────── Parsear address_components ───────── */
function parseAddressComponents(components = []) {
  const get = (type) => components.find((c) => c.types?.includes(type)) || null;

  const route = get("route")?.long_name || "";
  const street_number = get("street_number")?.long_name || "";
  const sublocality = get("sublocality")?.long_name || get("neighborhood")?.long_name || "";
  const locality = get("locality")?.long_name || get("administrative_area_level_2")?.long_name || "";
  const admin1 = get("administrative_area_level_1")?.long_name || "";
  const postal = get("postal_code")?.long_name || "";
  const country = get("country")?.long_name || "";

  return {
    street: route,
    number: street_number,
    neighborhood: sublocality,
    city: locality,
    stateStr: admin1,
    postalCode: postal,
    country,
  };
}

/* ───────── Normaliza país a ISO2 para Geocoder (string, no array) ───────── */
function toGeocoderCountry(s) {
  if (!s) return "mx";
  const t = String(s).trim().toLowerCase();
  if (["mx", "méxico", "mexico"].includes(t)) return "mx";
  if (/^[a-z]{2}$/i.test(t)) return t.toLowerCase();
  return undefined;
}

/* ───────── Promisificar Geocoder ───────── */
function geocodeRequest(req) {
  return new Promise((resolve, reject) => {
    if (!window.google?.maps?.Geocoder) {
      reject(new Error("Google Maps JS no está cargado (Geocoder)."));
      return;
    }
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode(req, (results, status) => {
      if (status === "OK" && Array.isArray(results)) {
        resolve({ results, status });
      } else {
        reject(new Error(status || "GEOCODER_STATUS_UNDEFINED"));
      }
    });
  });
}

export default function PropertyMapSection({
  address,
  normalizedAddress,
  placeId,
  location,
  mapId = "",
  setAddress,
  setNormalizedAddress,
  setPlaceId,
  setLocation,
}) {
  const [openPicker, setOpenPicker] = React.useState(false);
  const [mapsUrl, setMapsUrl] = React.useState("");

  // Dirección estructurada
  const [street, setStreet] = React.useState("");
  const [number, setNumber] = React.useState("");
  const [neighborhood, setNeighborhood] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateStr, setStateStr] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [country, setCountry] = React.useState("México");

  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");

  /* ───────── Aplicar URL de Google Maps ───────── */
  async function applyGoogleMapsUrl() {
    const { placeId: pid, location: loc } = parseGoogleMapsUrl(mapsUrl);
    if (!pid && !loc) {
      alert("No pude leer la URL. Pega una URL completa de Google Maps (no acortada).");
      return;
    }

    if (pid && window.google?.maps?.places) {
      try {
        await new Promise((resolve, reject) => {
          const svc = new google.maps.places.PlacesService(document.createElement("div"));
          svc.getDetails(
            { placeId: pid, fields: ["formatted_address", "geometry", "place_id", "address_components"] },
            (res, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && res) {
                const gloc = res.geometry?.location;
                setPlaceId(res.place_id || pid);
                setNormalizedAddress(res.formatted_address || null);
                setAddress(res.formatted_address || address);
                if (gloc) setLocation({ lat: gloc.lat(), lng: gloc.lng() });

                const comps = parseAddressComponents(res.address_components || []);
                if (comps.street) setStreet(comps.street);
                if (comps.number) setNumber(comps.number);
                if (comps.neighborhood) setNeighborhood(comps.neighborhood);
                if (comps.city) setCity(comps.city);
                if (comps.stateStr) setStateStr(comps.stateStr);
                if (comps.postalCode) setPostalCode(comps.postalCode);
                if (comps.country) setCountry(comps.country);

                resolve();
              } else {
                reject(new Error(status || "Places error"));
              }
            }
          );
        });
      } catch {}
    }

    if (loc) {
      setLocation(loc);
      if (!pid) {
        setPlaceId(null);
        setNormalizedAddress(null);
        setAddress(`${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`);
      }
    }

    setMapsUrl("");
  }

  /* ───────── Geocodificar: texto libre o campos ───────── */
  async function geocodeEasy() {
    setErr("");
    setBusy(true);
    try {
      let query = (address || "").trim();
      if (!query) {
        query = buildAddressString({ street, number, neighborhood, city, stateStr, postalCode, country });
      }
      if (!query) {
        setErr("Ingresa texto libre o llena al menos calle/ciudad/estado.");
        return;
      }

      const countryCode = toGeocoderCountry(country);
      const geocodeArgs = { address: query, region: "mx" };
      if (countryCode) geocodeArgs.componentRestrictions = { country: countryCode };

      const { results } = await geocodeRequest(geocodeArgs);

      const best = results[0];
      const gloc = best.geometry?.location;

      setPlaceId(best.place_id || null);
      setNormalizedAddress(best.formatted_address || null);
      if (!address?.trim()) setAddress(best.formatted_address || query);
      if (gloc) setLocation({ lat: gloc.lat(), lng: gloc.lng() });

      const comps = parseAddressComponents(best.address_components || []);
      if (comps.street) setStreet(comps.street);
      if (comps.number) setNumber(comps.number);
      if (comps.neighborhood) setNeighborhood(comps.neighborhood);
      if (comps.city) setCity(comps.city);
      if (comps.stateStr) setStateStr(comps.stateStr);
      if (comps.postalCode) setPostalCode(comps.postalCode);
      if (comps.country) setCountry(comps.country || "México");
    } catch (e) {
      const m =
        e.message === "ZERO_RESULTS" ? "No se encontraron resultados para esa dirección." :
        e.message === "OVER_QUERY_LIMIT" ? "Límite de geocodificación excedido temporalmente." :
        e.message === "REQUEST_DENIED" ? "Geocoder denegado (revisa tu API key y permisos)." :
        e.message === "INVALID_REQUEST" ? "Solicitud inválida para Geocoder." :
        e.message === "GEOCODER_STATUS_UNDEFINED" ? "No se obtuvo estado del Geocoder." :
        e.message || "No se pudo geocodificar la dirección.";
      setErr(m);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="md:col-span-2">
      {/* ——— Dirección en texto libre ——— */}
      <label className="mb-2 block text-sm font-semibold text-[#0f172a]">Dirección (texto libre)</label>

      {/* En móvil: columna; desde md: fila */}
      <div className="flex flex-col gap-2 md:flex-row">
        <div className="flex-1">
          <input
            type="text"
            className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
            placeholder="Escribe la dirección tal como quieres mostrarla."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            autoComplete="off"
          />

          {/* URL de Google Maps: en móvil apilado; en sm+ en fila */}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              className="flex-1 rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
              placeholder="Pega una URL completa de Google Maps (no acortada)"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              autoComplete="off"
            />
            <button
              type="button"
              onClick={applyGoogleMapsUrl}
              className="shrink-0 rounded-lg border border-brand-fog px-3 py-2 text-sm font-semibold hover:bg-gray-50"
              title="Leer y aplicar URL"
            >
              Usar URL
            </button>
          </div>

          {normalizedAddress && (
            <p className="mt-1 text-xs text-[#374151]">
              <b>Normalizado:</b> {normalizedAddress}
              {placeId ? ` — placeId: ${placeId}` : ""}
            </p>
          )}
          {location && (
            <p className="mt-1 text-xs text-[#374151]">
              <b>Coords:</b> {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
            </p>
          )}
        </div>

        {/* Botón: ancho completo en móvil; auto en md+ */}
        <button
          type="button"
          onClick={() => setOpenPicker(true)}
          className={`w-full md:w-auto rounded-lg px-3 py-2 text-sm font-semibold transition
            ${location
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "border border-brand-fog text-[#0f172a] hover:bg-gray-50"}`}
          title="Ajustar en mapa"
        >
          Ajustar en mapa
        </button>
      </div>

      {/* ——— Dirección estructurada ——— */}
      <div className="mt-6 rounded-lg border border-brand-fog bg-white/60 p-3">
        <div className="mb-2 text-sm font-semibold text-[#0f172a]">Dirección estructurada (opcional)</div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs text-[#64748b]">Calle</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">Número</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">Colonia</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">Ciudad / Municipio</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">Estado</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={stateStr} onChange={(e) => setStateStr(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">C.P.</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} inputMode="numeric" autoComplete="off" />
          </div>
          <div>
            <label className="text-xs text-[#64748b]">País</label>
            <input className="mt-1 w-full rounded border px-2 py-1" value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="off" />
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={geocodeEasy}
            disabled={busy}
            className="rounded-lg border border-brand-fog px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60"
          >
            {busy ? "Buscando…" : "Buscar en Google"}
          </button>
          {!!err && <span className="text-xs text-red-600">{err}</span>}
        </div>

        <p className="mt-1 text-[11px] text-[#64748b]">
          Usaré el texto libre si está lleno; si no, construiré la dirección con estos campos y la geocodificaré.
        </p>
      </div>

      {/* Picker para ajustar pin */}
      <MapPinPicker
        open={openPicker}
        initial={location || null}
        onClose={() => setOpenPicker(false)}
        onConfirm={(coords) => {
          setOpenPicker(false);
          setLocation(coords);
        }}
        mapId={mapId}
      />
    </div>
  );
}