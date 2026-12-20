import { afterEach, describe, expect, test, vi } from "vitest";
import { loadBatchPosts, loadSavedTrip } from "./api";

afterEach(() => vi.unstubAllGlobals());

function stub(routes: Record<string, { status: number; body?: unknown }>) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    void init;
    const r = routes[url] ?? { status: 404 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const OWN = { id: "dep-1", shortName: "UBIT" };
const OPTION = {
  rank: 1,
  label: "Fastest",
  totalMinutes: 34,
  fare: { minRs: null, maxRs: 60, note: "" },
  changes: 1,
  path: [],
  legs: [
    { mode: "bus", routeNumber: "W-11", from: "Gulshan", to: "Point 9", minutes: 14, source: "s", lastChecked: "2026-12", stale: false },
    { mode: "walk", from: "Gate", to: "UBIT", minutes: 18, source: "s", lastChecked: "2026-12", stale: false },
  ],
};

describe("home api: saved trip (T-11)", () => {
  test("no saved home: no trip, and the planner is not called", async () => {
    const fn = stub({ "/api/trip/saved": { status: 200, body: { home: null, departmentId: null } } });
    expect(await loadSavedTrip(OWN)).toBeNull();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("plans the saved home to KU and summarises the best option", async () => {
    const fn = stub({
      "/api/trip/saved": { status: 200, body: { home: { lat: 24.9, lng: 67.1, label: "Gulshan Block 13" }, departmentId: null } },
      "/api/trip/plan": { status: 200, body: { covered: true, hasWalkingData: true, options: [OPTION] } },
    });
    const trip = await loadSavedTrip(OWN);
    expect(trip).toEqual({
      fromLabel: "Gulshan Block 13",
      toLabel: "UBIT",
      totalMinutes: 34,
      fareRs: 60,
      legs: [
        { mode: "bus", label: "W-11", minutes: 14 },
        { mode: "walk", label: "Walk", minutes: 18 },
      ],
    });
    const plan = fn.mock.calls.find(([u]) => u === "/api/trip/plan")![1] as RequestInit;
    expect(JSON.parse(String(plan.body))).toEqual({ from: { lat: 24.9, lng: 67.1 }, departmentId: "dep-1", direction: "to_ku" });
  });

  test("an area that is not covered is an error the card can retry, not an empty card", async () => {
    stub({
      "/api/trip/saved": { status: 200, body: { home: { lat: 1, lng: 2, label: null }, departmentId: "dep-1" } },
      "/api/trip/plan": { status: 200, body: { covered: false, hasWalkingData: false, options: [] } },
    });
    await expect(loadSavedTrip(OWN)).rejects.toThrow("NO_ROUTE");
  });
});

describe("home api: wall posts (T-05)", () => {
  test("reads the newest three from the wall and keeps only what the card shows", async () => {
    const fn = stub({
      "/api/walls/batch/b1/posts?sort=newest&limit=3": {
        status: 200,
        body: { items: [{ id: "p1", title: "Which point?", answered: true, replyCount: 2, createdAt: "2026-12-20T08:00:00Z", author: { name: "Sana", email: "x@y.z" } }] },
      },
    });
    expect(await loadBatchPosts("b1")).toEqual([{ id: "p1", title: "Which point?", authorName: "Sana", replyCount: 2, answered: true, createdAt: "2026-12-20T08:00:00Z" }]);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
