"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { divIcon } from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  kind: "event" | "restaurant";
  highlighted?: boolean;
}

// divIcon dots instead of Leaflet's default image markers: keeps the map
// self-contained (no icon asset URLs to configure with the bundler).
function pinIcon(kind: MapPin["kind"], highlighted: boolean) {
  const color = kind === "event" ? "#7c3aed" : "#ea580c";
  const size = highlighted ? 22 : 14;
  return divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function MapView({
  center,
  pins,
}: {
  center: { lat: number; lng: number };
  pins: MapPin[];
}) {
  return (
    <MapContainer
      key={`${center.lat},${center.lng}`}
      center={[center.lat, center.lng]}
      zoom={13}
      className="h-full w-full rounded-xl"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((pin) => (
        <Marker
          key={pin.id}
          position={[pin.lat, pin.lng]}
          icon={pinIcon(pin.kind, pin.highlighted ?? false)}
        >
          <Popup>
            <strong>{pin.label}</strong>
            {pin.sublabel && (
              <>
                <br />
                {pin.sublabel}
              </>
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
