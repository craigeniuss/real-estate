"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = L.divIcon({
  className: "listing-map-marker",
  html: `<span aria-hidden="true"></span>`,
  iconSize: [22, 22],
  iconAnchor: [11, 22],
  popupAnchor: [0, -18],
});

function MapReady({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom);
    const frame = window.requestAnimationFrame(() => map.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [lat, lng, map, zoom]);
  return null;
}

export function PublicListingMap({
  address,
  lat,
  lng,
  zoom,
  label,
  showMarker,
}: {
  address: string;
  lat: number;
  lng: number;
  zoom: number;
  label: string;
  showMarker: boolean;
}) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={zoom}
      scrollWheelZoom={false}
      className="h-80 w-full md:h-[32rem]"
      aria-label={`Interactive map of ${address}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {showMarker ? (
        <Marker position={[lat, lng]} icon={markerIcon}>
          <Popup>
            <strong>{address}</strong>
            <br />
            {label}
          </Popup>
        </Marker>
      ) : null}
      <MapReady lat={lat} lng={lng} zoom={zoom} />
    </MapContainer>
  );
}
