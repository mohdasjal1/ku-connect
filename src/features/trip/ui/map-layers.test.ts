import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import type { Leg } from "../types";
import { ROUTE_COLOR, routeLayers } from "./map-layers";

// T-12: what the map draws for the selected option (owner decisions A and B, D-226).
const leg = (l: Partial<Leg>): Leg => ({ mode: "walk", from: "A", to: "B", minutes: 5, source: "s", lastChecked: "2026-12", stale: false, ...l });

const legs: Leg[] = [
  leg({ mode: "walk", from: "Home", to: "Alpha Stop", path: [[24.9, 67.0], [24.901, 67.0]] }),
  leg({ mode: "bus", routeNumber: "B1", from: "Alpha Stop", to: "Bravo Stop", path: [[24.901, 67.0], [24.93, 67.0], [24.95, 67.0]] }),
  leg({ mode: "point", routeNumber: "P1", from: "Bravo Stop", to: "KU Gate", path: [[24.95, 67.0], [24.99, 67.0]] }),
  leg({ mode: "walk", from: "KU Gate", to: "UBIT", path: [[24.99, 67.0], [24.995, 67.0]] }),
];

describe("routeLayers", () => {
  test("rides are solid lines, walks are dashed, one line per leg", () => {
    const { lines } = routeLayers(legs);
    expect(lines.map((l) => l.dashed)).toEqual([true, false, false, true]);
    expect(lines[1].positions).toEqual([[24.901, 67.0], [24.93, 67.0], [24.95, 67.0]]);
  });

  test("markers: start, every stop between legs, destination; short labels (the legend says which is which)", () => {
    const { markers } = routeLayers(legs);
    expect(markers).toEqual([
      { kind: "start", position: [24.9, 67.0], label: "Home", showLabel: true },
      // 111 m from the start: its label would cover the start label, so it shows on hover or tap only.
      { kind: "stop", position: [24.901, 67.0], label: "Alpha Stop", showLabel: false },
      { kind: "stop", position: [24.95, 67.0], label: "Bravo Stop", showLabel: true },
      { kind: "stop", position: [24.99, 67.0], label: "KU Gate", showLabel: false },
      { kind: "end", position: [24.995, 67.0], label: "UBIT", showLabel: true },
    ]);
  });

  test("stops a ride passes through get small unlabelled dots, so the line visibly follows the stops", () => {
    const { vias } = routeLayers(legs);
    expect(vias).toEqual([[24.93, 67.0]]);
  });

  test("bounds cover every point", () => {
    expect(routeLayers(legs).bounds).toEqual([[24.9, 67.0], [24.995, 67.0]]);
  });

  test("legs without a path draw nothing (older API response)", () => {
    expect(routeLayers([leg({})])).toEqual({ lines: [], markers: [], vias: [], bounds: null });
  });
});

test("route colour is the design token, not the error colour", () => {
  const tokens = JSON.parse(readFileSync(join(process.cwd(), "design/DESIGN_TOKENS.json"), "utf8"));
  expect(ROUTE_COLOR).toBe(tokens.color.route.value);
  expect(ROUTE_COLOR).not.toBe(tokens.color.brick.value);
});
