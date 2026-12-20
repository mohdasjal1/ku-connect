// T-11 step 4 without a database: the engine on the committed T-10 seed data (planTripSeed), as the API
// would load it. Departments are keyed by name here; in the API they are database ids.
import { describe, expect, test } from "vitest";
import { planTripSeed } from "../../prisma/seed/trip";
import { buildTripGraph, planTrip } from "../../src/features/trip/engine";
import type { TripData } from "../../src/features/trip/types";

const seed = planTripSeed();
const data: TripData = {
  stops: seed.stops.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, type: s.type, departmentId: s.departmentName })),
  routes: seed.routes.map((r) => ({ ...r, stops: r.stops.map((rs) => ({ stopId: rs.stopId, minutesFromPrevious: rs.minutesFromPrevious })) })),
  walks: seed.walks,
  areas: seed.areas,
};
const area = (name: string) => seed.areas.find((a) => a.name === name)!;
const centre = (name: string) => ({ lat: area(name).centreLat, lng: area(name).centreLng });

describe("trip engine on the T-10 seed data", () => {
  const graph = buildTripGraph(data);

  test.each(["Gulshan-e-Iqbal", "Gulistan-e-Jauhar", "Nazimabad"])("%s to UBIT: 1 to 3 options ending at UBIT (AC18)", (name) => {
    const r = planTrip(graph, { from: centre(name), departmentId: "Computer Science (UBIT)", direction: "to_ku" });
    expect(r.covered).toBe(true);
    expect(r.hasWalkingData).toBe(true);
    expect(r.options.length).toBeGreaterThanOrEqual(1);
    expect(r.options.length).toBeLessThanOrEqual(3);
    for (const o of r.options) {
      expect(o.legs.at(-1)).toMatchObject({ mode: "walk", to: "UBIT (Computer Science)" });
      expect(o.legs.every((l) => l.source && /^\d{4}-\d{2}$/.test(l.lastChecked))).toBe(true);
    }
  });

  test("UBIT back to Gulshan-e-Iqbal: options start with the department walk", () => {
    const r = planTrip(graph, { from: centre("Gulshan-e-Iqbal"), departmentId: "Computer Science (UBIT)", direction: "to_home" });
    expect(r.options.length).toBeGreaterThanOrEqual(1);
    for (const o of r.options) expect(o.legs[0]).toMatchObject({ mode: "walk", from: "UBIT (Computer Science)" });
  });

  test("Pharmacy has no walk yet: options end at a gate", () => {
    const r = planTrip(graph, { from: centre("Gulshan-e-Iqbal"), departmentId: "Pharmacy", direction: "to_ku" });
    expect(r.hasWalkingData).toBe(false);
    expect(r.notice).toBe("Walking directions coming soon");
  });

  test("a plan takes well under 500 ms, graph build included (Rec.)", () => {
    const t0 = performance.now();
    const fresh = buildTripGraph(data);
    for (const name of ["Gulshan-e-Iqbal", "Gulistan-e-Jauhar", "Nazimabad"])
      for (const direction of ["to_ku", "to_home"] as const) planTrip(fresh, { from: centre(name), departmentId: "Computer Science (UBIT)", direction });
    const perPlan = (performance.now() - t0) / 6;
    expect(perPlan).toBeLessThan(500);
  });
});

describe("trip engine on the T-10 seed data: review fixes", () => {
  const graph = buildTripGraph(data);

  test("Nazimabad home from UBIT gets 3 options (#2)", () => {
    const r = planTrip(graph, { from: centre("Nazimabad"), departmentId: "Computer Science (UBIT)", direction: "to_home" });
    expect(r.options).toHaveLength(3);
  });

  test("a pin 2.4 km west of Gulshan's centre gets the long-walk notice (#3)", () => {
    const pin = { lat: area("Gulshan-e-Iqbal").centreLat, lng: area("Gulshan-e-Iqbal").centreLng - 0.0237 };
    const r = planTrip(graph, { from: pin, departmentId: "Computer Science (UBIT)", direction: "to_ku" });
    expect(r.notice).toMatch(/^Long walk to the first stop/);
    // The minutes in the notice are the walk the fastest option really takes.
    expect(r.notice).toContain(`about ${r.options[0].legs[0].minutes} min`);
  });
});
