import { describe, expect, test } from "vitest";
import { clockTime, dayLabel, firstName, listTime, parseDbTime, sameKarachiDay, subLine } from "./format";

// "Now" = Saturday 19 Dec 2026, 15:00 in Karachi (10:00 UTC).
const NOW = new Date("2026-12-19T10:00:00.000Z");

describe("listTime (S11 row times)", () => {
  test("minutes and hours today", () => {
    expect(listTime("2026-12-19T09:58:00.000Z", NOW)).toBe("2m");
    expect(listTime("2026-12-19T09:59:45.000Z", NOW)).toBe("now");
    expect(listTime("2026-12-19T09:00:00.000Z", NOW)).toBe("1h");
  });
  test("yesterday, this week, older (Karachi calendar days)", () => {
    expect(listTime("2026-12-18T12:00:00.000Z", NOW)).toBe("Yesterday");
    // 18 Dec 19:30 UTC is already 19 Dec 00:30 in Karachi → today → hours
    expect(listTime("2026-12-18T19:30:00.000Z", NOW)).toBe("14h");
    expect(listTime("2026-12-14T08:00:00.000Z", NOW)).toBe("Mon");
    expect(listTime("2026-12-01T08:00:00.000Z", NOW)).toBe("1 Dec");
  });
});

describe("dayLabel (thread separators, 'Request accepted · Sunday')", () => {
  test("Today, Yesterday, weekday within a week, then a date", () => {
    expect(dayLabel("2026-12-19T05:00:00.000Z", NOW)).toBe("Today");
    expect(dayLabel("2026-12-18T05:00:00.000Z", NOW)).toBe("Yesterday");
    expect(dayLabel("2026-12-13T05:00:00.000Z", NOW)).toBe("Sunday");
    expect(dayLabel("2026-11-30T05:00:00.000Z", NOW)).toBe("30 Nov 2026");
  });
});

describe("clockTime", () => {
  test("12-hour Karachi time with lower-case am/pm", () => {
    expect(clockTime("2026-12-19T17:42:00.000Z")).toBe("10:42 pm");
    expect(clockTime("2026-12-19T04:05:00.000Z")).toBe("9:05 am");
  });
});

describe("helpers", () => {
  test("sameKarachiDay uses Karachi midnight", () => {
    expect(sameKarachiDay("2026-12-18T18:59:00.000Z", "2026-12-18T19:01:00.000Z")).toBe(false);
    expect(sameKarachiDay("2026-12-18T19:01:00.000Z", "2026-12-19T18:00:00.000Z")).toBe(true);
  });
  test("parseDbTime: Realtime sends UTC timestamps without a zone", () => {
    expect(parseDbTime("2026-12-19T19:47:20.868")).toBe("2026-12-19T19:47:20.868Z");
    expect(parseDbTime("2026-12-19T19:47:20.868Z")).toBe("2026-12-19T19:47:20.868Z");
    expect(parseDbTime("2026-12-19 19:47:20.868+00")).toBe("2026-12-19T19:47:20.868Z");
  });
  test("firstName and subLine", () => {
    expect(firstName("Rabia Naqvi")).toBe("Rabia");
    expect(subLine({ department: { shortName: "Pharmacy" }, batch: { label: "PharmD 2027" } })).toBe(
      "Pharmacy · PharmD 2027",
    );
    expect(subLine({ department: null, batch: null })).toBe("");
  });
});
