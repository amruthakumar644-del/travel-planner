"use client"; // the map only works in the browser

import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css"; // the map's styling

type MapPlace = {
  name: string;
  day: number;
  latitude: number;
  longitude: number;
};

export default function TripMap({ places }: { places: MapPlace[] }) {
  // Keep only places that have real coordinates
  const valid = places.filter(
    (p) =>
      typeof p.latitude === "number" &&
      typeof p.longitude === "number" &&
      !(p.latitude === 0 && p.longitude === 0)
  );

  // If the AI gave no usable coordinates, show nothing
  if (valid.length === 0) return null;

  const points = valid.map(
    (p) => [p.latitude, p.longitude] as [number, number]
  );

  return (
    <MapContainer
      // "bounds" makes the map zoom so every dot is visible
      bounds={points}
      boundsOptions={{ padding: [40, 40] }}
      scrollWheelZoom={false}
      style={{ height: "400px", width: "100%" }}
      className="rounded-lg border"
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* One blue dot for each place */}
      {valid.map((p) => (
        <CircleMarker
          key={`${p.day}-${p.name}`}
          center={[p.latitude, p.longitude]}
          radius={9}
          pathOptions={{ color: "#2563eb", fillOpacity: 0.8 }}
        >
          <Popup>
            Day {p.day}: {p.name}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}