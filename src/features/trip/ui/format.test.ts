import { describe, expect, test } from "vitest";
import type { Leg, TripOption } from "../types";
import { legDetail, legTitle, modeBar, monthLabel, optionHeading, plate, sourceLine } from "./format";

// T-12: text shown on S14 option cards and legs (design/screen-specs/S14-trip-planner.md).
const leg = (l: Partial<Leg>): Leg => ({ mode: "walk", from: "A", to: "B", minutes: 5, source: "Team survey", lastChecked: "2026-12", stale: false, ...l });
const option = (o: Partial<TripOption>): TripOption => ({ rank: 1, label: "Fastest", totalMinutes: 64, fare: { minRs: 100, maxRs: 100, note: "about Rs 100" }, changes: 2, legs: [], path: [], ...o });

describe("dates and sources (BR-017)", () => {
  test.each([
    ["2024-10", "Oct 2024"],
    ["2025-06", "June 2025"],
    ["2026-12", "Dec 2026"],
    ["2025-09", "Sept 2025"],
  ])("monthLabel(%s) = %s", (m, out) => expect(monthLabel(m)).toBe(out));

  test("source line: source · checked month", () => {
    expect(sourceLine(leg({ source: "DAR Lab bus dataset", lastChecked: "2024-10" }))).toBe("DAR Lab bus dataset · checked Oct 2024");
  });
});

describe("option heading", () => {
  test.each([
    [option({}), "Option 1 · Fastest · 2 changes"],
    [option({ rank: 2, label: "Alternative", changes: 1 }), "Option 2 · 1 change"],
    [option({ rank: 3, label: "No point bus", changes: 1 }), "Option 3 · No point bus · 1 change"],
    [option({ rank: 2, label: "Fewer changes", changes: 0 }), "Option 2 · Fewer changes · No changes"],
  ])("%#", (o, text) => expect(optionHeading(o)).toBe(text));
});

describe("leg text", () => {
  test("titles by mode, as drawn", () => {
    expect(legTitle(leg({ mode: "chingchi", to: "Gulshan Chowrangi" }))).toBe("Chingchi to Gulshan Chowrangi");
    expect(legTitle(leg({ mode: "bus", routeNumber: "W-11", to: "NIPA Chowrangi" }))).toBe("W-11 to NIPA Chowrangi");
    expect(legTitle(leg({ mode: "point", routeNumber: "Point 9", from: "NIPA", to: "Silver Jubilee Gate" }))).toBe("Point 9, NIPA to Silver Jubilee Gate");
    expect(legTitle(leg({ mode: "walk", from: "Silver Jubilee Gate", to: "UBIT" }))).toBe("Silver Jubilee Gate to UBIT");
  });

  test("detail: where to get on, pickup window and fare text", () => {
    expect(legDetail(leg({ mode: "bus", routeNumber: "W-11", from: "Gulshan Chowrangi", fare: "about Rs 40" }))).toBe("Get on at Gulshan Chowrangi · about Rs 40");
    expect(legDetail(leg({ mode: "point", routeNumber: "Point 9", pickupWindow: "Pickup 7:15-7:45 AM to KU, Mon-Fri", fare: "to be confirmed" }))).toBe("Pickup 7:15-7:45 AM to KU, Mon-Fri · fare to be confirmed");
    expect(legDetail(leg({ mode: "walk" }))).toBe("");
  });

  test("plates: mode word and a short name that fits", () => {
    expect(plate(leg({ mode: "point", routeNumber: "Point 9" }))).toEqual({ kind: "Point", name: "9" });
    expect(plate(leg({ mode: "point", routeNumber: "Point 6 or Point 9" }))).toEqual({ kind: "Point", name: "6/9" });
    expect(plate(leg({ mode: "point", routeNumber: "Point 1 or Point 2 +6 more" }))).toEqual({ kind: "Point", name: "1/2 +6" });
    expect(plate(leg({ mode: "bus", routeNumber: "W-11" }))).toEqual({ kind: "Bus", name: "W-11" });
    expect(plate(leg({ mode: "walk", minutes: 18 }))).toEqual({ kind: "Walk", name: "18 min" });
    expect(plate(leg({ mode: "chingchi" }))).toEqual({ kind: "Chingchi", name: "" });
  });
});

test("mode bar: one segment per leg, sized by minutes", () => {
  const o = option({ legs: [leg({ mode: "walk", minutes: 6 }), leg({ mode: "bus", minutes: 14 }), leg({ mode: "point", minutes: 22 })] });
  expect(modeBar(o)).toEqual([
    { mode: "walk", grow: 6 },
    { mode: "bus", grow: 14 },
    { mode: "point", grow: 22 },
  ]);
});
