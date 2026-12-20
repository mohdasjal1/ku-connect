import { beforeEach, describe, expect, test, vi } from "vitest";

// T-11: graph cache (ARCHITECTURE §6). The database is mocked: no connection is made.
const findMany = { stop: vi.fn(), route: vi.fn(), walk: vi.fn(), area: vi.fn() };
vi.mock("@/server/db", () => ({
  getDb: () => ({
    stop: { findMany: findMany.stop },
    route: { findMany: findMany.route },
    walk: { findMany: findMany.walk },
    area: { findMany: findMany.area },
  }),
}));

const { getTripGraph, resetTripGraphCache } = await import("./graph");

beforeEach(() => {
  resetTripGraphCache();
  for (const f of Object.values(findMany)) f.mockReset().mockResolvedValue([]);
});

describe("getTripGraph", () => {
  test("two requests at once load the data once and share the graph", async () => {
    const [a, b] = await Promise.all([getTripGraph(), getTripGraph()]);
    expect(a).toBe(b);
    expect(findMany.stop).toHaveBeenCalledTimes(1);
    await getTripGraph();
    expect(findMany.stop).toHaveBeenCalledTimes(1);
  });

  test("a failed load is not cached: the next request tries again", async () => {
    findMany.stop.mockRejectedValueOnce(new Error("db down"));
    await expect(getTripGraph()).rejects.toThrow("db down");
    await expect(getTripGraph()).resolves.toBeTruthy();
    expect(findMany.stop).toHaveBeenCalledTimes(2);
  });

  test("resetTripGraphCache forces a reload", async () => {
    await getTripGraph();
    resetTripGraphCache();
    await getTripGraph();
    expect(findMany.stop).toHaveBeenCalledTimes(2);
  });
});
