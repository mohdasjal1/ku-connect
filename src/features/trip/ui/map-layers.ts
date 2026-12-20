import type { Leg } from "../types";

// T-12: what the trip map draws for the selected option (D-226, Proposed). Plain data, so it is tested
// without Leaflet. Rides (bus, point, chingchi) are solid lines, walks are dashed; both in the route red.

/** Same value as the `route` design token (checked by map-layers.test.ts). Leaflet needs a real colour. */
export const ROUTE_COLOR = "#D0201A";

export type Point = [number, number];
export type RouteLine = { key: string; positions: Point[]; dashed: boolean };
/** `showLabel`: the name stays on the map; false when it would sit on top of another label (hover or tap shows it). */
export type RouteMarker = { kind: "start" | "stop" | "end"; position: Point; label: string; showLabel: boolean };

/** Labels closer than this share of the route's size would overlap at the zoom the map fits to. */
const CROWDED = 0.3;
/** `vias`: stops a ride passes through without getting on or off (small dots, no label). */
export type RouteLayers = { lines: RouteLine[]; markers: RouteMarker[]; vias: Point[]; bounds: [Point, Point] | null };

export function routeLayers(legs: Leg[]): RouteLayers {
  const drawn = legs.filter((l) => l.path && l.path.length >= 2);
  if (!drawn.length) return { lines: [], markers: [], vias: [], bounds: null };

  const lines = drawn.map((l, i) => ({ key: `${i}-${l.mode}`, positions: l.path!, dashed: l.mode === "walk" }));

  const first = drawn[0];
  const last = drawn.at(-1)!;
  const all = drawn.flatMap((l) => l.path!);
  const lats = all.map((p) => p[0]);
  const lngs = all.map((p) => p[1]);
  const bounds: [Point, Point] = [
    [Math.min(...lats), Math.min(...lngs)],
    [Math.max(...lats), Math.max(...lngs)],
  ];

  // Distances in degrees, longitude scaled for Karachi's latitude; good enough to judge crowding.
  const k = Math.cos((bounds[0][0] * Math.PI) / 180);
  const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * k);
  const room = Math.max(dist(bounds[0], bounds[1]) * CROWDED, 1e-9);

  const start: RouteMarker = { kind: "start", position: first.path![0], label: first.from, showLabel: true };
  const end: RouteMarker = { kind: "end", position: last.path!.at(-1)!, label: last.to, showLabel: true };
  const shown: Point[] = [start.position, end.position];
  const stops: RouteMarker[] = [];
  for (let i = 1; i < drawn.length; i++) {
    const position = drawn[i].path![0];
    const showLabel = shown.every((s) => dist(s, position) >= room);
    if (showLabel) shown.push(position);
    stops.push({ kind: "stop", position, label: drawn[i].from, showLabel });
  }
  const markers = [start, ...stops, end];

  const vias = drawn.filter((l) => l.mode !== "walk").flatMap((l) => l.path!.slice(1, -1));
  return { lines, markers, vias, bounds };
}
