import { useEffect, useRef } from "react";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useGoogleMapsLoader } from "../lib/gmapsLoader"; // 👈

export default function MapPinPicker({ open, initial, onClose, onConfirm, mapId }) {
  const { isLoaded } = useGoogleMapsLoader(); // 👈

  const defaultCenter = { lat: 19.4326, lng: -99.1332 };
  const center = initial || defaultCenter;
  const markerRef = useRef(center);

  useEffect(() => {
    markerRef.current = initial || center;
  }, [initial]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-brand-fog bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="font-heading text-base font-bold text-[#0f172a]">Ajustar ubicación</h3>
          <button onClick={onClose} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Cerrar</button>
        </div>

        <div className="h-[420px]">
          {!isLoaded ? (
            <div className="grid h-full place-items-center text-sm text-gray-500">Cargando mapa…</div>
          ) : (
            <GoogleMap
              mapContainerClassName="h-full w-full"
              center={center}
              zoom={16}
              options={{ disableDefaultUI: true, zoomControl: true, gestureHandling: "greedy", mapId: mapId || undefined }}
              onClick={(e) => {
                if (!e.latLng) return;
                markerRef.current = { lat: e.latLng.lat(), lng: e.latLng.lng() };
              }}
            >
              <Marker
                position={markerRef.current}
                draggable
                onDragEnd={(e) => {
                  if (!e.latLng) return;
                  markerRef.current = { lat: e.latLng.lat(), lng: e.latLng.lng() };
                }}
              />
            </GoogleMap>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t px-4 py-3">
          <button onClick={onClose} className="rounded border px-3 py-2 text-sm hover:bg-gray-50">Cancelar</button>
          <button onClick={() => onConfirm?.(markerRef.current)} className="rounded bg-brand-primary px-4 py-2 text-sm font-heading font-bold text-white hover:opacity-90">
            Usar esta ubicación
          </button>
        </div>
      </div>
    </div>
  );
}