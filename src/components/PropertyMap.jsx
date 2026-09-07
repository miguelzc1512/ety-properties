// src/components/PropertyMap.jsx
import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useGoogleMapsLoader } from "../lib/gmapsLoader";

// Normaliza location
function toLatLng(loc) {
  if (!loc) return null;
  if (Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) return { lat: +loc.lat, lng: +loc.lng };
  if (Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) return { lat: +loc.latitude, lng: +loc.longitude };
  if (Number.isFinite(loc._lat) && Number.isFinite(loc._long)) return { lat: +loc._lat, lng: +loc._long };
  return null;
}

const PIN_URL = "/MarcadorMapa.svg"; // desde /public
const PIN_HEIGHT = 80;                    // ← AJUSTA el tamaño (alto en px)
const TIP_OFFSET_PX = 0;                  // si tu SVG tiene un margen abajo, pon 1–3 px

export default function PropertyMap({
  location,
  className = "",
  heightClass = "h-96",
  defaultCenter = { lat: 19.4326, lng: -99.1332 },
}) {
  const { isLoaded } = useGoogleMapsLoader();
  const mapId = import.meta.env.VITE_GMAPS_MAP_ID || "";
  const point = useMemo(() => toLatLng(location), [location]);
  const mapRef = useRef(null);

  // 1) Cargamos el SVG para conocer su relación de aspecto real
  const [pinSize, setPinSize] = useState({ width: PIN_HEIGHT, height: PIN_HEIGHT });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalWidth / img.naturalHeight || 1;
      setPinSize({ width: Math.round(PIN_HEIGHT * ratio), height: PIN_HEIGHT });
    };
    img.src = PIN_URL;
  }, []);

  const onLoad = useCallback(
    (map) => {
      mapRef.current = map;
      if (point) { map.setCenter(point); map.setZoom(16); }
      else { map.setCenter(defaultCenter); map.setZoom(12); }
    },
    [point, defaultCenter]
  );

  // 2) Definimos el icono con anchor EXACTO en la punta inferior
  const icon = useMemo(() => {
    if (!isLoaded || !window.google) return undefined;
    const { width, height } = pinSize;
    return {
      url: PIN_URL,
      scaledSize: new window.google.maps.Size(width, height),
      // Centro horizontal (width/2), base vertical (height - TIP_OFFSET_PX)
      anchor: new window.google.maps.Point(Math.round(width / 2), Math.round(height - TIP_OFFSET_PX)),
    };
  }, [isLoaded, pinSize]);

  return (
    <div className={`w-full overflow-hidden rounded-lg border border-gray-200 bg-white ${heightClass} ${className}`}>
      {!isLoaded ? (
        <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">
          Cargando mapa…
        </div>
      ) : (
        <GoogleMap
          onLoad={onLoad}
          mapContainerClassName="h-full w-full"
          options={{
            mapId: mapId || undefined,
            disableDefaultUI: true,
            zoomControl: true,
            gestureHandling: "greedy",
          }}
        >
          {point && (
            <Marker
              position={point}
              icon={icon}
              // 3) Evita la “optimización” por canvas que causa micro-desplazamientos
              optimized={false}
              zIndex={100}
            />
          )}
        </GoogleMap>
      )}
    </div>
  );
}