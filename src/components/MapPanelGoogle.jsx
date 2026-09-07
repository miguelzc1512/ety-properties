// src/components/MapPanelGoogle.jsx
import { useMemo, useCallback, useEffect, useRef } from "react";
import { GoogleMap } from "@react-google-maps/api";
import { useNavigate } from "react-router-dom";
import { useGoogleMapsLoader } from "../lib/gmapsLoader";
import { useLang } from "../context/LangContext.jsx";

export default function MapPanelGoogle({
  items = [],
  className = "",
  defaultCenter = { lat: 19.4326, lng: -99.1332 },
  onMarkerClick,
}) {
  const navigate = useNavigate();
  const mapId = import.meta.env.VITE_GMAPS_MAP_ID || "";
  const { isLoaded } = useGoogleMapsLoader();
  const { lang } = useLang();

  const T = {
    loading: lang === "en" ? "Loading map…" : "Cargando mapa…",
    empty: lang === "en" ? "No properties with location." : "No hay propiedades con ubicación.",
  };

  const customMapStyle = useMemo(() => [], []);

  const CATEGORY_ICON = {
    Departamento: "apartment",
    Casa: "home",
    "Casa en condominio": "gite",
    Duplex: "holiday_village",
    "Terreno/lote": "terrain",
    Rancho: "agriculture",
    Edificio: "location_city",
    Oficina: "business_center",
    "Oficina comercial": "business_center",
    "Local comercial": "storefront",
    "Local en centro comercial": "storefront",
    "Bodega comercial": "warehouse",
    "Nave industrial": "factory",
    "Propiedad productiva": "precision_manufacturing",
    Escuela: "school",
    Hotel: "hotel",
    "Villas/bungalow": "holiday_village",
    "Aportación venta/renta": "handshake",
    Otros: "more_horiz",
  };

  const points = useMemo(
    () =>
      (items || []).filter(
        (p) =>
          p?.location &&
          Number.isFinite(p.location.lat) &&
          Number.isFinite(p.location.lng)
      ),
    [items]
  );

  const mapRef = useRef(null);
  const markersRef = useRef([]); // para limpiar

  const fmtPrice = (n) =>
    typeof n === "number"
      ? n.toLocaleString(lang === "en" ? "en-US" : "es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 0,
      })
      : lang === "en" ? "N/A" : "N/D";

  const normOp = (v) => String(v || "").trim().toLowerCase();
  const colorsByOp = (op) => {
    const o = normOp(op);
    if (o === "renta" || o === "rent") return { bg: "#f2e6da", text: "#0f172a" };
    if (o === "compra/renta" || o === "buy/rent") return { bg: "#7ba4b8", text: "#ffffff" };
    if (o === "hospedaje" || o === "stay") return { bg: "#e6e5e5", text: "#0f172a" };
    return { bg: "#003C56", text: "#ffffff" }; // venta / default
  };

  /** Crea contenido DOM para AdvancedMarker con handlers de hover */
  const createBubbleNode = (p) => {
    const isStay = ["hospedaje", "stay"].includes(normOp(p.operation));
    const iconName = CATEGORY_ICON[p.category] ?? CATEGORY_ICON.Otros;
    const { bg, text } = colorsByOp(p.operation);

    const root = document.createElement("div");
    root.style.position = "relative";
    root.style.transform = "translate(-50%, -100%)";
    root.style.whiteSpace = "nowrap";
    root.style.userSelect = "none";
    root.style.pointerEvents = "auto"; // hover sobre contenido
    root.style.cursor = "pointer";

    const wrap = document.createElement("div");
    wrap.style.display = "inline-block";
    wrap.style.transition = "transform .16s ease, box-shadow .16s ease, filter .16s ease";
    wrap.style.transformOrigin = "center bottom";

    const pill = document.createElement("div");
    pill.style.display = "inline-flex";
    pill.style.alignItems = "center";
    pill.style.gap = isStay ? "0px" : "6px"; // sin separación si no hay ícono
    pill.style.background = bg;
    pill.style.color = text;
    pill.style.fontWeight = "700";
    pill.style.fontFamily = "Poppins, system-ui, sans-serif";
    pill.style.fontSize = "12px";
    pill.style.padding = "8px 12px";
    pill.style.borderRadius = "999px";
    pill.style.boxShadow = "0 6px 16px rgba(0,0,0,.18)";
    pill.style.border = "2px solid #ffffff";

    // 👉 Para hospedaje NO agregamos el ícono; solo el precio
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

    // limpia anteriores
    markersRef.current.forEach((m) => m.setMap && m.setMap(null));
    markersRef.current = [];

    let canUseAdvanced = false;
    let AdvancedMarkerElement = null;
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
          position: { lat: p.location.lat, lng: p.location.lng },
          content: root,
          zIndex: 10,
        });

        const click = () =>
          onMarkerClick ? onMarkerClick(p) : window.location.assign(`/property/${p.id}`);

        const enter = () => {
          hoverOn();
          marker.zIndex = 1000; // primer plano
        };
        const leave = () => {
          hoverOff();
          marker.zIndex = 10;
        };

        // Eventos: por compatibilidad usamos ambos canales
        marker.addListener?.("gmp-click", click);
        marker.addListener?.("click", click);

        marker.addListener?.("gmp-mouseenter", enter);
        marker.addListener?.("gmp-mouseleave", leave);
        marker.addListener?.("mouseover", enter);
        marker.addListener?.("mouseout", leave);

        // …y también en el DOM
        root.addEventListener("mouseenter", enter);
        root.addEventListener("mouseleave", leave);
        root.addEventListener("click", click);

        markersRef.current.push(marker);
      });
    } else {
      // Marcadores clásicos (sin ícono de categoría, solo círculo + precio)
      points.forEach((p) => {
        const { bg, text } = colorsByOp(p.operation);
        const baseScale = 18;
        const hoverScale = 21;

        const marker = new window.google.maps.Marker({
          map: mapRef.current,
          position: { lat: p.location.lat, lng: p.location.lng },
          label: {
            text: fmtPrice(p.price),
            color: text,
            fontSize: "12px",
            fontWeight: "700",
          },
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

        const click = () =>
          onMarkerClick ? onMarkerClick(p) : window.location.assign(`/property/${p.id}`);

        const enter = () => {
          marker.setZIndex(1000);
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
  }, [isLoaded, points, onMarkerClick, mapId, lang]);

  // encuadre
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

  const fitToBounds = useCallback(() => {
    if (!mapRef.current) return;
    if (!points.length) {
      mapRef.current.setCenter(defaultCenter);
      mapRef.current.setZoom(12);
    } else {
      const raw = new window.google.maps.LatLngBounds();
      points.forEach((p) => raw.extend({ lat: p.location.lat, lng: p.location.lng }));
      const expanded = expandBounds(raw, 0.12);
      mapRef.current.fitBounds(expanded, 80);
    }
  }, [points, defaultCenter]);

  const onLoad = useCallback(
    async (map) => {
      mapRef.current = map;
      fitToBounds();
      await buildMarkers();
    },
    [fitToBounds, buildMarkers]
  );

  useEffect(() => {
    if (mapRef.current && isLoaded) {
      buildMarkers();
      fitToBounds();
    }
  }, [points, isLoaded, buildMarkers, fitToBounds]);

  useEffect(() => {
    return () => {
      markersRef.current.forEach((m) => m.setMap && m.setMap(null));
      markersRef.current = [];
    };
  }, []);

  return (
    <div className={className}>
      <div className="relative z-0 h-[500px] w-full overflow-hidden rounded-xl border border-brand-fog shadow-card">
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