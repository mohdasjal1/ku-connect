"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { ROUTE_COLOR, type RouteLayers } from "./map-layers";

// MapPanel (S14): Leaflet + OpenStreetMap tiles with attribution (Q-10, D-019; OSM tile usage policy).
// Loaded only in the browser (TripMapLazy, next/dynamic ssr: false). The selected option is drawn in the
// route red (D-226): rides solid, walks dashed, each over a white casing so it reads on any tile colour.
// Markers are circle markers (no image icons), each with a text label; the cards stay the full text version.

const KU_VIEW: [number, number] = [24.93, 67.1];
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function FitRoute({ bounds }: { bounds: RouteLayers["bounds"] }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [56, 56], maxZoom: 16, animate: !reducedMotion() });
  }, [map, bounds]);
  return null;
}

function PinDrop({ on, onPin }: { on: boolean; onPin: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(e) {
      if (on) onPin({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

// Start: large, dark green with a white ring. Stops: white with a red ring. Destination: large, red with a
// white ring. Via stops (ridden through): small red dots. Colours match the legend under the map title.
const GREEN = "#1F5B45"; // the green token
const MARKER = {
  start: { radius: 10, className: "kc-map-start", color: "#FFFFFF", fillColor: GREEN, weight: 3 },
  stop: { radius: 7, className: "kc-map-stop", color: ROUTE_COLOR, fillColor: "#FFFFFF", weight: 3 },
  end: { radius: 10, className: "kc-map-end", color: "#FFFFFF", fillColor: ROUTE_COLOR, weight: 3 },
} as const;

export function TripMap({
  layers,
  pinMode,
  onPin,
  label = "Trip map",
}: {
  layers: RouteLayers | null;
  pinMode: boolean;
  onPin: (p: { lat: number; lng: number }) => void;
  label?: string;
}) {
  return (
    <MapContainer center={KU_VIEW} zoom={12} scrollWheelZoom={false} className={pinMode ? "kc-trip-leaflet is-pin-mode" : "kc-trip-leaflet"} aria-label={label}>
      <TileLayer url={TILES} attribution={ATTRIBUTION} />
      <PinDrop on={pinMode} onPin={onPin} />
      {layers && (
        <>
          <FitRoute bounds={layers.bounds} />
          {layers.lines.map((l) => (
            <Polyline key={`${l.key}-casing`} positions={l.positions} className="kc-route-casing" pathOptions={{ color: "#FFFFFF", weight: 10, opacity: 0.95, lineCap: "round", lineJoin: "round" }} />
          ))}
          {layers.lines.map((l) => (
            <Polyline
              key={l.key}
              positions={l.positions}
              // className as a prop: react-leaflet sets it only when the line is created.
              className="kc-route-line"
              pathOptions={{ color: ROUTE_COLOR, weight: 6, opacity: 1, lineJoin: "round", ...(l.dashed ? { dashArray: "1 11", lineCap: "round" as const } : { lineCap: "round" as const }) }}
            />
          ))}
          {layers.vias.map((v, i) => (
            <CircleMarker key={`via-${i}`} center={v} radius={3} className="kc-map-via" pathOptions={{ color: "#FFFFFF", fillColor: ROUTE_COLOR, fillOpacity: 1, weight: 1.5 }} />
          ))}
          {layers.markers.map((m, i) => {
            const s = MARKER[m.kind];
            return (
              <CircleMarker
                key={`${m.kind}-${i}`}
                center={m.position}
                radius={s.radius}
                className={s.className}
                pathOptions={{ color: s.color, fillColor: s.fillColor, fillOpacity: 1, weight: s.weight }}
              >
                <Tooltip direction={m.kind === "end" ? "top" : m.kind === "start" ? "bottom" : "auto"} offset={m.kind === "stop" ? [8, 0] : [0, m.kind === "end" ? -10 : 10]} permanent={m.showLabel} className={`kc-map-label kc-map-label-${m.kind}`}>
                  {m.label}
                </Tooltip>
              </CircleMarker>
            );
          })}
        </>
      )}
    </MapContainer>
  );
}
