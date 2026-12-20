import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildTripGraph } from "./engine";
import type { TripData } from "./types";

// T-11: trip service with the database and graph mocked (no connection).
const AREA = "11111111-1111-4111-8111-111111111111";
const UBIT = "22222222-2222-4222-8222-222222222222";
const PHARMACY = "33333333-3333-4333-8333-333333333333";
const ME = "44444444-4444-4444-8444-444444444444";

const data: TripData = {
  stops: [
    { id: "G", name: "KU Gate", lat: 24.99, lng: 67.0, type: "KU_GATE", departmentId: null },
    { id: "D", name: "UBIT", lat: 24.995, lng: 67.0, type: "DEPARTMENT", departmentId: UBIT },
    { id: "P", name: "Pharmacy", lat: 24.996, lng: 67.01, type: "DEPARTMENT", departmentId: PHARMACY },
  ],
  routes: [],
  walks: [{ fromStopId: "G", toStopId: "D", minutes: 18, source: "spec estimate", lastChecked: new Date("2026-12-17T00:00:00Z") }],
  areas: [{ id: AREA, name: "Gulistan-e-Jauhar", aliases: ["Johar", "Jauhar Mor"], centreLat: 24.9175, centreLng: 67.13, radiusM: 3000 }],
};

const db = {
  department: { findMany: vi.fn(), findUnique: vi.fn() },
  savedHome: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
};
vi.mock("@/server/db", () => ({ getDb: () => db }));
vi.mock("@/server/trip/graph", () => ({ getTripGraph: async () => buildTripGraph(data) }));

const service = await import("./service");

beforeEach(() => {
  vi.clearAllMocks();
  db.department.findMany.mockResolvedValue([
    { id: PHARMACY, name: "Pharmacy" },
    { id: UBIT, name: "Computer Science (UBIT)" },
  ]);
  db.department.findUnique.mockImplementation(async ({ where }: { where: { id: string } }) => ([UBIT, PHARMACY].includes(where.id) ? { id: where.id } : null));
});

describe("areas and destinations", () => {
  test("area search matches names and aliases, case ignored", async () => {
    expect((await service.listAreas("JOHAR")).items).toEqual([{ id: AREA, name: "Gulistan-e-Jauhar" }]);
    expect((await service.listAreas("mor")).items).toHaveLength(1);
    expect((await service.listAreas("nazimabad")).items).toEqual([]);
    expect((await service.listAreas()).items).toHaveLength(1);
  });

  test("destinations flag departments with a walk", async () => {
    expect((await service.listDestinations()).items).toEqual([
      { departmentId: PHARMACY, name: "Pharmacy", hasWalkingData: false },
      { departmentId: UBIT, name: "Computer Science (UBIT)", hasWalkingData: true },
    ]);
  });
});

describe("plan", () => {
  test("unknown area id: 422 AREA_NOT_RECOGNIZED", async () => {
    await expect(service.plan({ from: { areaId: ME }, departmentId: UBIT, direction: "to_ku" })).rejects.toMatchObject({ status: 422, code: "AREA_NOT_RECOGNIZED" });
  });

  test("unknown department: 400 VALIDATION", async () => {
    await expect(service.plan({ from: { areaId: AREA }, departmentId: ME, direction: "to_ku" })).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  test("an area id plans from the area centre", async () => {
    const r = await service.plan({ from: { areaId: AREA }, departmentId: UBIT, direction: "to_ku" });
    expect(r.hasWalkingData).toBe(true);
  });
});

describe("saved home (BR-018)", () => {
  test("read, write and delete only by the given user id", async () => {
    db.savedHome.findUnique.mockResolvedValue({ lat: 24.92, lng: 67.09, label: "Home", departmentId: UBIT });
    expect(await service.getSaved(ME)).toEqual({ home: { lat: 24.92, lng: 67.09, label: "Home" }, departmentId: UBIT });
    expect(db.savedHome.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: ME } }));

    await service.putSaved(ME, { lat: 24.92, lng: 67.09 });
    expect(db.savedHome.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: ME }, create: expect.objectContaining({ userId: ME }) }));

    await service.deleteSaved(ME);
    expect(db.savedHome.deleteMany).toHaveBeenCalledWith({ where: { userId: ME } });
  });

  test("nothing saved: home null", async () => {
    db.savedHome.findUnique.mockResolvedValue(null);
    expect(await service.getSaved(ME)).toEqual({ home: null, departmentId: null });
  });

  test("saving with an unknown department: 400, nothing written", async () => {
    await expect(service.putSaved(ME, { lat: 24.92, lng: 67.09, departmentId: AREA })).rejects.toMatchObject({ status: 400 });
    expect(db.savedHome.upsert).not.toHaveBeenCalled();
  });
});
