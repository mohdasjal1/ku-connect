import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-11 trip planner API over HTTP against the running app, on the seeded T-10 data: AC18–AC21 and
// BR-018 (the saved home is readable only by its owner). Creates two students ("t11-…") and removes
// them and their saved homes afterwards. Needs the trip seed (27 stops, 20 routes, 1 walk, 3 areas).

const db = adminPrisma();
const service = serviceClient();
const PASSWORD = "t11-password-123";
const ids: string[] = [];

type Leg = { mode: string; from: string; to: string; minutes: number; source: string; lastChecked: string; stale: boolean; pickupWindow?: string; fare?: string; path?: [number, number][] };
type Option = { rank: number; label: string; totalMinutes: number; fare: { minRs: number | null; maxRs: number | null; note: string }; changes: number; legs: Leg[]; path: [number, number][] };
type Plan = { covered: boolean; hasWalkingData: boolean; options: Option[]; gateWalk?: Leg; notice?: string };

async function student(): Promise<{ id: string; s: Session }> {
  const email = `t11-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role: "STUDENT" } });
  if (error) throw error;
  ids.push(data.user.id);
  const batch = await db.batch.findFirstOrThrow({ select: { id: true, program: { select: { departmentId: true } } } });
  await db.user.create({ data: { id: data.user.id, name: `T11 ${randomUUID().slice(0, 4)}`, email, role: "STUDENT", batchId: batch.id, departmentId: batch.program.departmentId } });
  const s = new Session();
  expect((await s.json("/api/auth/login", { email, password: PASSWORD })).status).toBe(200);
  return { id: data.user.id, s };
}

const visitor = new Session();
let ubit: string;
let pharmacy: string;
let gulshan: string;

const planFor = async (body: unknown, s = visitor) => {
  const res = await s.json("/api/trip/plan", body);
  return { status: res.status, body: (await res.json()) as Plan & { error?: { code: string } } };
};

beforeAll(async () => {
  await assertServerUp();
  ubit = (await db.department.findUniqueOrThrow({ where: { name: "Computer Science (UBIT)" }, select: { id: true } })).id;
  pharmacy = (await db.department.findUniqueOrThrow({ where: { name: "Pharmacy" }, select: { id: true } })).id;
  gulshan = (await db.area.findUniqueOrThrow({ where: { name: "Gulshan-e-Iqbal" }, select: { id: true } })).id;
});

afterAll(async () => {
  await db.savedHome.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  for (const id of ids) await service.auth.admin.deleteUser(id);
});

describe("areas and destinations (FR-026)", () => {
  test("areas search names and aliases, visitors allowed", async () => {
    const res = await visitor.fetch("/api/trip/areas?q=jauhar");
    expect(res.status).toBe(200);
    const { items } = (await res.json()) as { items: { id: string; name: string }[] };
    expect(items.map((a) => a.name)).toEqual(["Gulistan-e-Jauhar"]);
    expect(Object.keys(items[0]).sort()).toEqual(["id", "name"]);
  });

  test("destinations list every department with its walking-data flag", async () => {
    const res = await visitor.fetch("/api/trip/destinations");
    expect(res.status).toBe(200);
    const { items } = (await res.json()) as { items: { departmentId: string; name: string; hasWalkingData: boolean }[] };
    expect(items.find((d) => d.departmentId === ubit)?.hasWalkingData).toBe(true);
    expect(items.find((d) => d.departmentId === pharmacy)?.hasWalkingData).toBe(false);
  });
});

describe("plan", () => {
  test("AC18 + AC21: a visitor gets 1 to 3 options for a seeded area, each with legs, total, fare and map", async () => {
    const { status, body } = await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_ku" });
    expect(status).toBe(200);
    expect(body.covered).toBe(true);
    expect(body.options.length).toBeGreaterThanOrEqual(1);
    expect(body.options.length).toBeLessThanOrEqual(3);
    for (const o of body.options) {
      expect(o.legs.length).toBeGreaterThan(0);
      expect(o.totalMinutes).toBeGreaterThan(0);
      expect(o.fare.note).toBeTruthy();
      expect(o.path.length).toBeGreaterThan(1);
      // T-12: every leg carries its own map line (Proposed).
      for (const l of o.legs) expect(l.path!.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("AC19: every leg has a source and last checked month; 2024 bus data is stale, June 2025 points are not", async () => {
    const { body } = await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_ku" });
    const legs = body.options.flatMap((o) => o.legs);
    for (const l of legs) {
      expect(l.source).toBeTruthy();
      expect(l.lastChecked).toMatch(/^\d{4}-\d{2}$/);
    }
    for (const l of legs.filter((x) => x.mode === "bus")) expect(l.stale).toBe(true);
    for (const l of legs.filter((x) => x.mode === "point")) {
      expect(l.stale).toBe(false);
      expect(l.fare).toMatch(/to be confirmed/);
    }
  });

  test("point legs carry the pickup window for the direction", async () => {
    const to = (await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_ku" })).body;
    const back = (await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_home" })).body;
    expect(to.options.flatMap((o) => o.legs).find((l) => l.mode === "point")?.pickupWindow).toMatch(/7:15-7:45 AM/);
    expect(back.options.flatMap((o) => o.legs).find((l) => l.mode === "point")?.pickupWindow).toMatch(/1:30 PM/);
  });

  test("AC20: a pin outside seeded areas is not covered and gets the gate walk", async () => {
    const { status, body } = await planFor({ from: { lat: 24.8, lng: 66.98 }, departmentId: ubit, direction: "to_ku" });
    expect(status).toBe(200);
    expect(body).toMatchObject({ covered: false, options: [], notice: "We don't cover this area yet" });
    expect(body.gateWalk).toMatchObject({ mode: "walk", to: "UBIT (Computer Science)" });
  });

  test("FR-029: a department without walking data ends at a gate", async () => {
    const { body } = await planFor({ from: { areaId: gulshan }, departmentId: pharmacy, direction: "to_ku" });
    expect(body).toMatchObject({ covered: true, hasWalkingData: false, notice: "Walking directions coming soon" });
  });

  test("unknown area: 422 AREA_NOT_RECOGNIZED; bad input: 400", async () => {
    expect((await planFor({ from: { areaId: randomUUID() }, departmentId: ubit, direction: "to_ku" })).body.error?.code).toBe("AREA_NOT_RECOGNIZED");
    expect((await planFor({ from: {}, departmentId: ubit, direction: "to_ku" })).status).toBe(400);
    expect((await planFor({ from: { areaId: gulshan }, departmentId: randomUUID(), direction: "to_ku" })).status).toBe(400);
  });

  test("a plan request answers in under 500 ms once the graph is cached (Rec.)", async () => {
    await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_ku" });
    const t0 = performance.now();
    await planFor({ from: { areaId: gulshan }, departmentId: ubit, direction: "to_ku" });
    expect(performance.now() - t0).toBeLessThan(500);
  });
});

describe("saved home (FR-030/031, AC21, BR-018)", () => {
  test("AC21: a visitor cannot save or read a saved home", async () => {
    expect((await visitor.json("/api/trip/saved", { lat: 24.92, lng: 67.09 }, "PUT")).status).toBe(401);
    expect((await visitor.fetch("/api/trip/saved")).status).toBe(401);
  });

  test("BR-018: each student reads only their own home; others never see it", async () => {
    const a = await student();
    const b = await student();
    const put = await a.s.json("/api/trip/saved", { lat: 24.9246, lng: 67.0913, label: "Home", departmentId: ubit }, "PUT");
    expect(put.status).toBe(200);
    expect(await (await a.s.fetch("/api/trip/saved")).json()).toEqual({ home: { lat: 24.9246, lng: 67.0913, label: "Home" }, departmentId: ubit });
    expect(await (await b.s.fetch("/api/trip/saved")).json()).toEqual({ home: null, departmentId: null });
    // Nothing about A's home in what B can read about A.
    const person = await b.s.fetch(`/api/people/${a.id}`);
    expect(JSON.stringify(await person.json())).not.toMatch(/24\.9246|67\.0913/);

    expect((await a.s.fetch("/api/trip/saved", { method: "DELETE" })).status).toBe(204);
    expect(await (await a.s.fetch("/api/trip/saved")).json()).toEqual({ home: null, departmentId: null });
  });
});
