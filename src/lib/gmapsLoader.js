// Carga única de Google Maps para toda la app
import { useLoadScript } from "@react-google-maps/api";

export const GMAPS_LIBRARIES = /** @type {import("@react-google-maps/api").Libraries} */ ([
  "places", // añade otras si las necesitas, pero NO cambies la referencia
]);

export function useGoogleMapsLoader() {
  const apiKey = import.meta.env.VITE_GMAPS_API_KEY;
  // ¡IMPORTANTE!: pasamos SIEMPRE la misma referencia de GMAPS_LIBRARIES
  return useLoadScript({ googleMapsApiKey: apiKey, libraries: GMAPS_LIBRARIES });
}