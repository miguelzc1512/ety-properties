import { useEffect, useRef } from "react";
import { useGoogleMapsLoader } from "../lib/gmapsLoader"; // 👈 usa el loader único

export default function AddressAutocomplete({
  value,
  onChangeText,
  onResolvePlace,
  placeholder = "Calle, número, colonia, ciudad, estado, CP",
  countryBias = "mx",
}) {
  const inputRef = useRef(null);
  const { isLoaded } = useGoogleMapsLoader(); // 👈

  useEffect(() => {
    if (!isLoaded || !inputRef.current) return;

    const input = inputRef.current;
    const options = {
      fields: ["place_id", "formatted_address", "geometry"],
      componentRestrictions: countryBias
        ? { country: Array.isArray(countryBias) ? countryBias : [countryBias] }
        : undefined,
    };

    const ac = new window.google.maps.places.Autocomplete(input, options);
    const listener = ac.addListener("place_changed", () => {
      const plc = ac.getPlace();
      const formattedAddress = plc.formatted_address || input.value;
      const placeId = plc.place_id || null;
      const loc = plc.geometry?.location
        ? { lat: plc.geometry.location.lat(), lng: plc.geometry.location.lng() }
        : null;

      onChangeText?.(formattedAddress);
      if (loc) onResolvePlace?.({ formattedAddress, placeId, location: loc });
    });

    return () => window.google.maps.event.removeListener(listener);
  }, [isLoaded, onChangeText, onResolvePlace, countryBias]);

  return (
    <input
      ref={inputRef}
      className="w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/40"
      value={value}
      onChange={(e) => onChangeText?.(e.target.value)}
      placeholder={placeholder}
      disabled={!isLoaded}
    />
  );
}