// src/components/MapPanel.jsx
import { useMemo, useCallback, useEffect, useRef } from "react";
import { GoogleMap } from "@react-google-maps/api";
import { useNavigate } from "react-router-dom";
import { useGoogleMapsLoader } from "../lib/gmapsLoader";
import { useLang } from "../context/LangContext.jsx";

function toLatLng(loc) {
  if (!loc) return null;
  if (Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) return { lat: +loc.lat, lng: +loc.lng };
  if (Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) return { lat: +loc.latitude, lng: +loc.longitude };
  if (Number.isFinite(loc._lat) && Number.isFinite(loc._long)) return { lat: +loc._lat, lng: +loc._long };
  return null;
}

export default function MapPanel({
  showMap,
  items = [],
  className = "",
  defaultCenter = { lat: 19.4326, lng: -99.1332 },
  onMarkerClick,   // opcional
  onVisibleChange, // (ids[]) => void
  onMarkerHover,   // (id|null) => void
}) {
  const navigate = useNavigate();
  const mapId = import.meta.env.VITE_GMAPS_MAP_ID || "";
  const { isLoaded } = useGoogleMapsLoader();
  const { lang } = useLang();

  const T = {
    loading: lang === "en" ? "Loading map…" : "Cargando mapa…",
    empty: lang === "en" ? "No properties match your search." : "No hay propiedades que coincidan con tu búsqueda.",
  };

  const customMapStyle = useMemo(() => [], []);

  const CATEGORY_ICON = {
    Departamento: "apartment",
    Casa: "home",
    Terreno: "terrain",
    Oficina: "business_center",
    Bodega: "warehouse",
    Hotel: "hotel",
    Otros: "more_horiz",
  };

  const normOp = (v) => String(v || "").trim().toLowerCase();

  // Normaliza items a puntos con position
  const points = useMemo(
    () =>
      (items || [])
        .map((p) => {
          const position = toLatLng(p?.location);
          return position ? { ...p, position } : null;
        })
        .filter(Boolean),
    [items]
  );

  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const idleListenerRef = useRef(null);

  const fmtPrice = (n) =>
    typeof n === "number"
      ? n.toLocaleString(lang === "en" ? "en-US" : "es-MX", {
          style: "currency",
          currency: "MXN",
          maximumFractionDigits: 0,
        })
      : lang === "en" ? "N/A" : "N/D";

  const colorsByOp = (op) => {
    const o = normOp(op);
    if (o === "renta") return { bg: "#f2e6da", text: "#0f172a" };
    if (o === "hospedaje") return { bg: "#e6e5e5", text: "#0f172a" };
    return { bg: "#003C56", text: "#ffffff" };
  };

  // ===== visibles en viewport =====
  const lastVisibleKeyRef = useRef("");
  const computeVisibleIds = useCallback(() => {
    if (!mapRef.current || !window.google?.maps) return [];
    const bounds = mapRef.current.getBounds?.();
    if (!bounds) return [];
    const ids = [];
    points.forEach((p) => {
      const latLng = new window.google.maps.LatLng(p.position.lat, p.position.lng);
      if (bounds.contains(latLng)) ids.push(p.id);
    });
    return ids;
  }, [points]);

  const notifyVisible = useCallback(() => {
    const ids = computeVisibleIds();
    const key = ids.slice().sort().join("|");
    if (key !== lastVisibleKeyRef.current) {
      lastVisibleKeyRef.current = key;
      onVisibleChange?.(ids);
    }
  }, [computeVisibleIds, onVisibleChange]);

  // ===== marcadores =====
  const createBubbleNode = (p) => {
    const isStay = normOp(p.op) === "hospedaje";
    const iconName = CATEGORY_ICON[p.tipo] ?? CATEGORY_ICON.Otros;
    const { bg, text } = colorsByOp(p.op);

    const root = document.createElement("div");
    root.style.position = "relative";
    root.style.transform = "translate(-50%, -100%)";
    root.style.whiteSpace = "nowrap";
    root.style.userSelect = "none";
    root.style.pointerEvents = "auto";
    root.style.cursor = "pointer";

    const wrap = document.createElement("div");
    wrap.style.display = "inline-block";
    wrap.style.transition = "transform .16s ease, box-shadow .16s ease, filter .16s ease";
    wrap.style.transformOrigin = "center bottom";

    const pill = document.createElement("div");
    pill.style.display = "inline-flex";
    pill.style.alignItems = "center";
    pill.style.gap = isStay ? "0px" : "6px"; // sin separación si no hay icono
    pill.style.background = bg;
    pill.style.color = text;
    pill.style.fontWeight = "700";
    pill.style.fontFamily = "Poppins, system-ui, sans-serif";
    pill.style.fontSize = "12px";
    pill.style.padding = "8px 12px";
    pill.style.borderRadius = "999px";
    pill.style.boxShadow = "0 6px 16px rgba(0,0,0,.18)";
    pill.style.border = "2px solid #ffffff";

    // 👉 Para hospedaje, no agregamos el ícono; solo precio
    if (!isStay) {
      const iconSpan = document.createElement("span");
      iconSpan.className = "material-symbols-outlined";
      iconSpan.style.fontSize = "16px";
      iconSpan.textContent = iconName;
      pill.appendChild(iconSpan);
    }

    const priceSpan = document.createElement("span");
    priceSpan.textContent = fmtPrice(p.price);

    pill.appendChild(priceSpan);
    wrap.appendChild(pill);
    root.appendChild(wrap);

    const hoverOn = () => {
      wrap.style.transform = "scale(1.08)";
      pill.style.boxShadow = "0 10px 22px rgba(0,0,0,.22)";
      pill.style.filter = "brightness(1.02)";
    };
    const hoverOff = () => {
      wrap.style.transform = "scale(1)";
      pill.style.boxShadow = "0 6px 16px rgba(0,0,0,.18)";
      pill.style.filter = "none";
    };

    return { root, hoverOn, hoverOff };
  };

  const buildMarkers = useCallback(async () => {
    if (!mapRef.current || !isLoaded) return;

    // Limpia anteriores
    markersRef.current.forEach((m) => m.setMap && m.setMap(null));
    markersRef.current = [];

    let AdvancedMarkerElement = null;
    let canUseAdvanced = false;
    try {
      if (mapId) {
        const lib = await window.google.maps.importLibrary("marker");
        AdvancedMarkerElement = lib.AdvancedMarkerElement;
        canUseAdvanced = !!AdvancedMarkerElement;
      }
    } catch {
      canUseAdvanced = false;
    }

    if (canUseAdvanced) {
      points.forEach((p) => {
        const { root, hoverOn, hoverOff } = createBubbleNode(p);
        const marker = new AdvancedMarkerElement({
          map: mapRef.current,
          position: p.position,
          content: root,
          zIndex: 10,
        });

        const click = () => (onMarkerClick ? onMarkerClick(p) : navigate(`/property/${p.id}`));
        const enter = () => { hoverOn(); marker.zIndex = 1000; onMarkerHover?.(p.id); };
        const leave = () => { hoverOff(); marker.zIndex = 10; onMarkerHover?.(null); };

        marker.addListener?.("gmp-click", click);
        marker.addListener?.("click", click);
        marker.addListener?.("gmp-mouseenter", enter);
        marker.addListener?.("gmp-mouseleave", leave);
        marker.addListener?.("mouseover", enter);
        marker.addListener?.("mouseout", leave);

        root.addEventListener("mouseenter", enter);
        root.addEventListener("mouseleave", leave);
        root.addEventListener("click", click);

        markersRef.current.push(marker);
      });
    } else {
      // Fallback simple: círculo + etiqueta (ya no muestra icono de categoría)
      points.forEach((p) => {
        const { bg, text } = colorsByOp(p.op);
        const baseScale = 18;
        const hoverScale = 21;

        const marker = new window.google.maps.Marker({
          map: mapRef.current,
          position: p.position,
          label: { text: fmtPrice(p.price), color: text, fontSize: "12px", fontWeight: "700" },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: bg,
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            scale: baseScale,
          },
          zIndex: 10,
        });

        const click = () => (onMarkerClick ? onMarkerClick(p) : navigate(`/property/${p.id}`));
        const enter = () => {
          marker.setZIndex(1000);
          onMarkerHover?.(p.id);
          marker.setIcon({
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: bg,
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            scale: hoverScale,
          });
        };
        const leave = () => {
          onMarkerHover?.(null);
          marker.setZIndex(10);
          marker.setIcon({
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: bg,
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            scale: baseScale,
          });
        };

        marker.addListener("click", click);
        marker.addListener("mouseover", enter);
        marker.addListener("mouseout", leave);

        markersRef.current.push(marker);
      });
    }
  }, [isLoaded, points, navigate, onMarkerClick, mapId, onMarkerHover, lang]);

  // ===== encuadre SOLO una vez (primer render) =====
  const expandBounds = (bounds, factor = 0.12) => {
    const sw = bounds.getSouthWest();
    const ne = bounds.getNorthEast();
    const latPad = (ne.lat() - sw.lat()) * factor;
    const lngPad = (ne.lng() - sw.lng()) * factor;
    const newSW = new window.google.maps.LatLng(sw.lat() - latPad, sw.lng() - lngPad);
    const newNE = new window.google.maps.LatLng(ne.lat() + latPad, ne.lng() + lngPad);
    const expanded = new window.google.maps.LatLngBounds();
    expanded.extend(newSW);
    expanded.extend(newNE);
    return expanded;
  };

  const fitAllOnce = useCallback(() => {
    if (!mapRef.current) return;

    if (!points.length) {
      mapRef.current.setCenter(defaultCenter);
      mapRef.current.setZoom(12);
      return;
    }

    const raw = new window.google.maps.LatLngBounds();
    points.forEach((p) => raw.extend(p.position));
    const expanded = expandBounds(raw, 0.12);
    mapRef.current.fitBounds(expanded, 80);
  }, [points, defaultCenter]);

  const didFitOnceRef = useRef(false);

  const onLoad = useCallback(
    async (map) => {
      mapRef.current = map;

      // centro/zoom inicial una sola vez
      map.setCenter(defaultCenter);
      map.setZoom(12);

      // Construye marcadores
      await buildMarkers();

      // Encadre inicial SOLO una vez
      if (!didFitOnceRef.current) {
        fitAllOnce();
        didFitOnceRef.current = true;
      }

      // Visible ids
      idleListenerRef.current = map.addListener("idle", () => {
        window.requestAnimationFrame(() => notifyVisible());
      });
      notifyVisible();
    },
    [buildMarkers, fitAllOnce, notifyVisible, defaultCenter]
  );

  // Cuando cambian puntos o idioma: rebuild markers (para re-formatear precio)
  useEffect(() => {
    if (mapRef.current && isLoaded) {
      buildMarkers();
    }
  }, [points, isLoaded, buildMarkers, lang]);

  // Limpieza
  useEffect(() => {
    return () => {
      markersRef.current.forEach((m) => m.setMap && m.setMap(null));
      markersRef.current = [];
      if (idleListenerRef.current) {
        window.google?.maps?.event?.removeListener(idleListenerRef.current);
        idleListenerRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className={`transition-all duration-500 ${
        showMap ? "opacity-100 lg:basis-1/2" : "pointer-events-none opacity-0 lg:basis-0"
      } ${className}`}
    >
      <div className="relative z-0 h-[420px] w-full overflow-hidden rounded-2xl border border-brand-fog bg-white shadow-card lg:h-[calc(100vh-8rem)]">
        {!isLoaded ? (
          <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">
            {T.loading}
          </div>
        ) : (
          <>
            {!points.length && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <div className="rounded-lg border border-brand-fog bg-white/90 px-3 py-1 text-xs text-gray-600 shadow-sm">
                  {T.empty}
                </div>
              </div>
            )}
            <GoogleMap
              onLoad={onLoad}
              // no pasamos center/zoom para que quede NO controlado
              mapContainerClassName="h-full w-full"
              options={{
                mapId: mapId || undefined,
                styles: customMapStyle,
                disableDefaultUI: true,
                zoomControl: true,
                gestureHandling: "greedy",
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}