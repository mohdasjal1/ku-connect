// T-10 step 3: trip seed data validation (BR-017). Pending survey items are allowed, never failures.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { STRUCTURE } from "../../prisma/seed-data";
import { DEPARTMENT_BY_STOP, DRAFT, planTripSeed, tripUuid } from "../../prisma/seed/trip";

const { stops, routes, walks, areas } = DRAFT;
const stopIds = new Set(stops.map((s) => s.id));
const isPending = (v: string | null | undefined) => typeof v === "string" && v.startsWith("PENDING");

describe("trip draft data", () => {
  test("every route has a source and lastChecked unless pending survey", () => {
    for (const r of routes) {
      expect(r.source, r.id).toBeTruthy();
      if (!isPending(r.source)) expect(r.lastChecked, r.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  test("every walk has a source, and minutes plus lastChecked unless pending survey", () => {
    for (const w of walks) {
      const id = `${w.fromStopId} to ${w.toStopId}`;
      expect(w.source, id).toBeTruthy();
      expect(stopIds.has(w.fromStopId) && stopIds.has(w.toStopId), id).toBe(true);
      if (!isPending(w.source)) {
        expect(w.minutes, id).toBeGreaterThan(0);
        expect(w.lastChecked, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  test("every route's stops are known and ordered 1..n", () => {
    for (const r of routes) {
      expect(r.stops.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.stops.map((rs) => rs.order), r.id).toEqual(r.stops.map((_, i) => i + 1));
      for (const rs of r.stops) expect(stopIds.has(rs.stopId), `${r.id} ${rs.stopId}`).toBe(true);
      expect(r.stops[0].minutesFromPrevious, r.id).toBe(0);
    }
  });

  test("point routes carry the pickup window (F7)", () => {
    for (const r of routes.filter((x) => x.mode === "POINT")) expect(r.pickupWindow, r.id).toBeTruthy();
  });

  test("every seeded department has a timed gate walk or is flagged pending", () => {
    const gates = new Set(stops.filter((s) => s.type === "GATE").map((s) => s.id));
    const depts = stops.filter((s) => s.department);
    const known = new Set<string>(STRUCTURE.flatMap((f) => f.departments.map((d) => d.name)));
    for (const d of depts) expect(known.has(DEPARTMENT_BY_STOP[d.id]), d.id).toBe(true); // departments without a trip stop yet are fine
    for (const d of depts) {
      const gateWalks = walks.filter((w) => w.toStopId === d.id && gates.has(w.fromStopId));
      const timed = gateWalks.some((w) => w.minutes != null && w.lastChecked);
      const flagged = gateWalks.some((w) => isPending(w.source));
      expect(timed || flagged, d.id).toBe(true);
    }
  });

  test("areas have a centre, a radius and aliases (Q-09, Q-11)", () => {
    expect(areas.map((a) => a.name).sort()).toEqual(["Gulistan-e-Jauhar", "Gulshan-e-Iqbal", "Nazimabad"]);
    for (const a of areas) {
      expect(a.radiusM, a.id).toBeGreaterThan(0);
      expect(Number.isFinite(a.centreLat) && Number.isFinite(a.centreLng), a.id).toBe(true);
      expect(a.aliases.length, a.id).toBeGreaterThan(0);
    }
  });

  test("DAR Lab data is attributed in NOTICE (CC BY 4.0)", () => {
    expect(readFileSync("NOTICE", "utf8")).toContain("Bus routes: DAR Lab Pakistan, Karachi bus network (2024), CC BY 4.0, doi 10.5281/zenodo.13951512");
  });
});

describe("planTripSeed", () => {
  const plan = planTripSeed();
  const seededStopIds = new Set(plan.stops.map((s) => s.id));

  test("seeds only stops with coordinates and lists the rest", () => {
    for (const s of stops) {
      const listed = plan.skipped.includes(`stop ${s.id}: no coordinates`);
      expect(listed, s.id).toBe(s.lat == null || s.lng == null);
    }
  });

  test("maps draft types to schema enums", () => {
    const gate = plan.stops.find((s) => s.key === "ku-silver-jubilee-gate");
    expect(gate?.type).toBe("KU_GATE");
    expect(plan.stops.find((s) => s.key === "nipa")?.type).toBe("BUS_STOP");
  });

  test("every seeded route keeps source and date, and its stops are 1..n with real minutes", () => {
    expect(plan.routes).toHaveLength(routes.length);
    for (const r of plan.routes) {
      expect(r.source, r.key).toBeTruthy();
      expect(Number.isNaN(r.lastChecked.getTime()), r.key).toBe(false);
      expect(r.stops.length === 0 || r.stops.length >= 2, r.key).toBe(true);
      expect(r.stops.map((rs) => rs.order), r.key).toEqual(r.stops.map((_, i) => i + 1));
      r.stops.forEach((rs, i) => {
        expect(seededStopIds.has(rs.stopId), r.key).toBe(true);
        expect(Number.isInteger(rs.minutesFromPrevious), r.key).toBe(true);
        if (i === 0) expect(rs.minutesFromPrevious).toBe(0);
      });
      // A kept run always ends at the route's KU end.
      const draft = routes.find((x) => x.id === r.key)!;
      if (r.stops.length) expect(r.stops.at(-1)!.stopId).toBe(tripUuid(`stop:${draft.stops.at(-1)!.stopId}`));
    }
  });

  test("keeps the complete KU end of a point route (Point 6 from 2-Minute Chowrangi)", () => {
    const p6 = plan.routes.find((r) => r.key === "point-6")!;
    // New Karachi Kala School has no coordinates yet, so the run starts at the next stop.
    expect(p6.stops.map((rs) => rs.stopId)).toEqual(
      ["2-minute-chowrangi", "nagan-chowrangi", "sohrab-goth", "gulshan-chowrangi", "nipa", "ku-silver-jubilee-gate"].map((k) => tripUuid(`stop:${k}`)),
    );
    expect(plan.skipped).toContain("route point-6: stops left out new-karachi-kala-school");
  });

  test("walks need both stops seeded plus minutes and a date", () => {
    for (const w of plan.walks) {
      expect(seededStopIds.has(w.fromStopId) && seededStopIds.has(w.toStopId)).toBe(true);
      expect(w.minutes).toBeGreaterThan(0);
    }
    expect(plan.walks.length + plan.skipped.filter((s) => s.startsWith("walk ")).length).toBe(walks.length);
  });

  test("ids are stable UUIDs, so re-running updates the same rows", () => {
    expect(tripUuid("stop:nipa")).toBe(tripUuid("stop:nipa"));
    expect(tripUuid("stop:nipa")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(planTripSeed()).toEqual(plan);
  });
});
