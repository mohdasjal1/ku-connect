import { describe, expect, test } from "vitest";
import { TRIP } from "./constants";
import {
  buildTripGraph,
  ESTIMATE_WALK_SOURCE,
  isStale,
  NO_WALKING_DATA,
  NOT_COVERED,
  parseRs,
  pickupWindowFor,
  planTrip,
  rankOptions,
  REVERSE_BUS_NOTE,
} from "./engine";
import type { GraphRoute, Leg, TripData } from "./types";

// T-11 step 1: the engine on a small fixture graph (no database). 0.001° of latitude ≈ 111 m.
//
//   home ── S1 ──P1 (point, 34)────────────────► Gate ──walk 10──► Dept X
//            └──B1 (bus, 20)──► S2 ~111 m S3 ──B2 (bus, 10)──┘
//
// Option A: walk 2 + P1 34 + walk 10 = 46 min, 0 changes.
// Option B: walk 2 + B1 20 + walk 2 + B2 10 + walk 10 = 44 min of legs + one 5 min change = 49 min.

const POINT_FARE = "to be confirmed (reported PKR 10 per ride, June 2025)";
const BUS_FARE = "about Rs 50-80 (team to confirm)";
const day = (d: string) => new Date(`${d}T00:00:00Z`);

const route = (id: string, mode: GraphRoute["mode"], stops: [string, number][]): GraphRoute => ({
  id,
  number: id,
  mode,
  source: mode === "POINT" ? "KU Transport (secondary source)" : "DAR Lab bus network",
  lastChecked: day(mode === "POINT" ? "2025-06-02" : "2024-10-18"),
  fare: mode === "POINT" ? POINT_FARE : BUS_FARE,
  pickupWindow: mode === "POINT" ? "Pickup 7:15-7:45 AM to KU; return from 1:30 PM. Mon-Fri." : null,
  stops: stops.map(([stopId, minutesFromPrevious]) => ({ stopId, minutesFromPrevious })),
});

function fixture(extraRoutes: GraphRoute[] = []): TripData {
  return {
    stops: [
      { id: "S1", name: "Alpha Stop", lat: 24.901, lng: 67.0, type: "POINT_STOP", departmentId: null },
      { id: "S2", name: "Bravo Stop", lat: 24.95, lng: 67.0, type: "BUS_STOP", departmentId: null },
      { id: "S3", name: "Charlie Stop", lat: 24.951, lng: 67.0, type: "BUS_STOP", departmentId: null },
      { id: "G", name: "KU Gate", lat: 24.99, lng: 67.0, type: "KU_GATE", departmentId: null },
      { id: "G2", name: "KU Back Gate", lat: 24.99, lng: 67.01, type: "KU_GATE", departmentId: null },
      { id: "D", name: "Dept X", lat: 24.995, lng: 67.0, type: "DEPARTMENT", departmentId: "dX" },
      { id: "DY", name: "Dept Y", lat: 24.996, lng: 67.01, type: "DEPARTMENT", departmentId: "dY" },
    ],
    routes: [
      route("P1", "POINT", [["S1", 0], ["G", 34]]),
      route("B1", "BUS", [["S1", 0], ["S2", 20]]),
      route("B2", "BUS", [["S3", 0], ["G", 10]]),
      ...extraRoutes,
    ],
    walks: [{ fromStopId: "G", toStopId: "D", minutes: 10, source: "ESTIMATE from the project specification", lastChecked: day("2026-12-17") }],
    areas: [{ id: "A", name: "Fixture Town", aliases: ["Fixture"], centreLat: 24.9, centreLng: 67.0, radiusM: 2000 }],
  };
}

const NOW = day("2026-12-20");
const HOME = { lat: 24.9, lng: 67.0 };
const plan = (opts: { data?: TripData; to?: string; direction?: "to_ku" | "to_home"; from?: { lat: number; lng: number }; busesBothWays?: boolean } = {}) =>
  planTrip(buildTripGraph(opts.data ?? fixture(), { ...TRIP, busesBothWays: opts.busesBothWays ?? true }, NOW), {
    from: opts.from ?? HOME,
    departmentId: opts.to ?? "dX",
    direction: opts.direction ?? "to_ku",
  });
const vehicles = (legs: Leg[]) => legs.filter((l) => l.mode !== "walk").map((l) => l.routeNumber);

describe("trip engine: home to KU", () => {
  test("shortest path first, with every leg, total time and map path (AC18)", () => {
    const r = plan();
    expect(r.covered).toBe(true);
    expect(r.hasWalkingData).toBe(true);
    const [a] = r.options;
    expect(a.rank).toBe(1);
    expect(a.label).toBe("Fastest");
    expect(vehicles(a.legs)).toEqual(["P1"]);
    expect(a.legs.map((l) => [l.mode, l.from, l.to, l.minutes])).toEqual([
      ["walk", "Home", "Alpha Stop", 2],
      ["point", "Alpha Stop", "KU Gate", 34],
      ["walk", "KU Gate", "Dept X", 10],
    ]);
    expect(a.totalMinutes).toBe(46);
    expect(a.changes).toBe(0);
    expect(a.path[0]).toEqual([24.9, 67.0]);
    expect(a.path.at(-1)).toEqual([24.995, 67.0]);
  });

  test("a change of vehicle adds 5 minutes, so fewer changes can win (BR-025)", () => {
    const r = plan();
    const b = r.options.find((o) => o.changes === 1)!;
    expect(vehicles(b.legs)).toEqual(["B1", "B2"]);
    expect(b.legs.reduce((n, l) => n + l.minutes, 0)).toBe(44); // shorter legs than option A …
    expect(b.totalMinutes).toBe(49); // … but ranked after it once the change penalty is added
    expect(b.rank).toBe(2);
    expect(b.label).toBe("No point bus");
  });

  test("computed transfer walks are their own legs with the estimate source", () => {
    const b = plan().options[1];
    const transfer = b.legs.find((l) => l.from === "Bravo Stop")!;
    expect(transfer).toMatchObject({ mode: "walk", to: "Charlie Stop", minutes: 2, source: ESTIMATE_WALK_SOURCE, stale: false });
    const gate = b.legs.at(-1)!;
    expect(gate).toMatchObject({ mode: "walk", from: "KU Gate", to: "Dept X", minutes: 10, source: "ESTIMATE from the project specification", lastChecked: "2026-12" });
  });

  test("every leg has a source and last checked month; 2024 data is stale, June 2025 is not (AC19, BR-026)", () => {
    for (const o of plan().options)
      for (const l of o.legs) {
        expect(l.source).toBeTruthy();
        expect(l.lastChecked).toMatch(/^\d{4}-\d{2}$/);
      }
    const legs = plan().options.flatMap((o) => o.legs);
    expect(legs.find((l) => l.mode === "bus")).toMatchObject({ lastChecked: "2024-10", stale: true });
    expect(legs.find((l) => l.mode === "point")).toMatchObject({ lastChecked: "2025-06", stale: false });
  });

  test("point legs show the morning pickup window and fare to be confirmed, never Rs 0", () => {
    const a = plan().options[0];
    expect(a.legs[1]).toMatchObject({ pickupWindow: "Pickup 7:15-7:45 AM to KU, Mon-Fri", fare: POINT_FARE });
    expect(a.fare.note).toContain("to be confirmed");
    expect(a.fare.note).not.toMatch(/Rs 0/);
    expect(plan().options[1].fare).toMatchObject({ minRs: 100, maxRs: 160, note: "about Rs 100-160" });
  });

  test("buses ridden the way they are stored carry no direction note", () => {
    expect(plan().options.flatMap((o) => o.legs).some((l) => l.note)).toBe(false);
  });
});

describe("trip engine: KU to home", () => {
  test("reversed: department walk, point return from 1:30 PM, walk home", () => {
    const [a] = plan({ direction: "to_home" }).options;
    expect(a.legs.map((l) => [l.mode, l.from, l.to, l.minutes])).toEqual([
      ["walk", "Dept X", "KU Gate", 10],
      ["point", "KU Gate", "Alpha Stop", 34],
      ["walk", "Alpha Stop", "Home", 2],
    ]);
    expect(a.legs[1].pickupWindow).toBe("Return from 1:30 PM, Mon-Fri");
    expect(a.totalMinutes).toBe(46);
  });

  test("buses against their stored direction are allowed and flagged (Q-37)", () => {
    const b = plan({ direction: "to_home" }).options.find((o) => o.changes === 1)!;
    expect(vehicles(b.legs)).toEqual(["B2", "B1"]);
    for (const l of b.legs.filter((x) => x.mode === "bus")) expect(l.note).toBe(REVERSE_BUS_NOTE);
  });

  test("with buses one way only, no reversed bus is used", () => {
    const r = plan({ direction: "to_home", busesBothWays: false });
    expect(r.options.map((o) => vehicles(o.legs))).toEqual([["P1"]]);
  });

  test("points never run backwards in the morning", () => {
    // From near KU, the only way back to town would be P1 reversed; to KU it must not exist.
    const nearGate = { lat: 24.99, lng: 67.001 };
    const data = fixture();
    data.areas.push({ id: "K", name: "Near KU", aliases: [], centreLat: 24.99, centreLng: 67.0, radiusM: 500 });
    const r = plan({ data, from: nearGate });
    expect(r.options.flatMap((o) => o.legs).some((l) => l.mode === "point")).toBe(false);
  });
});

describe("trip engine: coverage and walking data (FR-029)", () => {
  test("pin outside every seeded area: not covered, no options, the gate walk (AC20)", () => {
    const r = plan({ from: { lat: 25.5, lng: 68.0 } });
    expect(r.covered).toBe(false);
    expect(r.options).toEqual([]);
    expect(r.notice).toBe(NOT_COVERED);
    expect(r.gateWalk).toMatchObject({ mode: "walk", from: "KU Gate", to: "Dept X", minutes: 10 });
  });

  test("department without a walk: options end at a gate with 'Walking directions coming soon'", () => {
    const r = plan({ to: "dY" });
    expect(r.covered).toBe(true);
    expect(r.hasWalkingData).toBe(false);
    expect(r.notice).toBe(NO_WALKING_DATA);
    expect(r.gateWalk).toBeUndefined();
    expect(r.options.length).toBeGreaterThan(0);
    for (const o of r.options) expect(o.legs.at(-1)!.to).toBe("KU Gate");
  });

  test("department with no stop at all behaves the same", () => {
    const r = plan({ to: "unknown-department" });
    expect(r.hasWalkingData).toBe(false);
    expect(r.options.every((o) => o.legs.at(-1)!.to === "KU Gate")).toBe(true);
  });
});

describe("trip engine: options", () => {
  test("at most 3 options, each a different vehicle sequence", () => {
    const data = fixture([
      route("P3", "POINT", [["S1", 0], ["G", 50]]),
      route("B3", "BUS", [["S1", 0], ["S2", 25]]),
      route("B4", "BUS", [["S3", 0], ["G", 12]]),
    ]);
    const r = plan({ data });
    expect(r.options).toHaveLength(3);
    const seqs = r.options.map((o) => vehicles(o.legs).join(">"));
    expect(new Set(seqs).size).toBe(3);
    expect(r.options.map((o) => o.rank)).toEqual([1, 2, 3]);
    const totals = r.options.map((o) => o.totalMinutes);
    expect([...totals].sort((x, y) => x - y)).toEqual(totals);
  });

  test("ties on total time go to fewer changes", () => {
    const base = { fare: { minRs: 0, maxRs: 0, note: "" }, legs: [], path: [] };
    const ranked = rankOptions([
      { ...base, totalMinutes: 40, changes: 2 },
      { ...base, totalMinutes: 40, changes: 0 },
      { ...base, totalMinutes: 35, changes: 1 },
      { ...base, totalMinutes: 50, changes: 0 },
    ]);
    expect(ranked.map((o) => [o.totalMinutes, o.changes])).toEqual([[35, 1], [40, 0], [40, 2]]);
    expect(ranked[1].label).toBe("Fewer changes");
  });
});

describe("trip engine: same ride on two routes", () => {
  test("two points with the same stops and times become one option", () => {
    const r = plan({ data: fixture([route("P2", "POINT", [["S1", 0], ["G", 34]])]) });
    const points = r.options.filter((o) => o.legs.some((l) => l.mode === "point"));
    expect(points).toHaveLength(1);
    expect(points[0].legs[1].routeNumber).toBe("P1 or P2");
  });
});

describe("trip engine: helpers", () => {
  test("stale cut-off is 2024-12 (BR-017)", () => {
    expect(isStale("2024-12")).toBe(true);
    expect(isStale("2024-10-18")).toBe(true);
    expect(isStale("2025-06")).toBe(false);
  });

  test("rupee amounts are read from fare text; other text gives none", () => {
    expect(parseRs(BUS_FARE)).toEqual([50, 80]);
    expect(parseRs("Rs 40")).toEqual([40, 40]);
    expect(parseRs(POINT_FARE)).toBeNull();
    expect(parseRs(null)).toBeNull();
  });

  test("pickup window for each direction; unsplittable text is kept whole", () => {
    const w = "Pickup 7:15-7:45 AM to KU; return from 1:30 PM. Mon-Fri.";
    expect(pickupWindowFor(w, "to_ku")).toBe("Pickup 7:15-7:45 AM to KU, Mon-Fri");
    expect(pickupWindowFor(w, "to_home")).toBe("Return from 1:30 PM, Mon-Fri");
    expect(pickupWindowFor("Pickup 7:15-7:45 AM to KU; return from 1:30 PM.", "to_home")).toBe("Return from 1:30 PM");
    expect(pickupWindowFor("Departure times unverified", "to_ku")).toBe("Departure times unverified");
    expect(pickupWindowFor(null, "to_ku")).toBeUndefined();
  });
});
