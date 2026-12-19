import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, BASE_URL, Session } from "./client";

// T-14 profile API over HTTP against the running app: name (FR-034), one program change (BR-002),
// saved home read/remove (owner only), delete account (BR-023).
// Throwaway "t14-…" students in seeded batches; everything is removed afterwards.

const db = adminPrisma();
const service = serviceClient();
const ids: string[] = [];

type Batch = { id: string; departmentId: string; programId: string; intakeYear: number };
type Student = { id: string; email: string; password: string; s: Session; batch: Batch };

async function batchOf(department: string, code: string, intakeYear: number): Promise<Batch> {
  const b = await db.batch.findFirstOrThrow({
    where: { intakeYear, program: { code, department: { name: department } } },
    select: { id: true, intakeYear: true, programId: true, program: { select: { departmentId: true } } },
  });
  return { id: b.id, departmentId: b.program.departmentId, programId: b.programId, intakeYear: b.intakeYear };
}

async function student(name: string, batch: Batch): Promise<Student> {
  const email = `t14-${randomUUID().slice(0, 8)}@example.com`;
  const password = randomBytes(12).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "STUDENT" } });
  if (error) throw error;
  ids.push(data.user.id);
  await db.user.create({ data: { id: data.user.id, name, email, batchId: batch.id, departmentId: batch.departmentId } });
  const s = new Session();
  expect((await s.json("/api/auth/login", { email, password })).status).toBe(200);
  return { id: data.user.id, email, password, s, batch };
}

const target = (b: Batch) => ({ departmentId: b.departmentId, programId: b.programId, intakeYear: b.intakeYear });
const change = (st: Student, b: Batch | Record<string, unknown>) => st.s.json("/api/me/program-change", "id" in b ? target(b as Batch) : b);
const me = async (st: Student) => (await st.s.fetch("/api/me")).json();

let bscs27: Batch, bscs26: Batch, pharm24: Batch;

beforeAll(async () => {
  await assertServerUp();
  [bscs27, bscs26, pharm24] = await Promise.all([
    batchOf("Computer Science (UBIT)", "BSCS", 2027),
    batchOf("Computer Science (UBIT)", "BSCS", 2026),
    batchOf("Pharmacy", "PharmD", 2024),
  ]);
}, 60_000);

afterAll(async () => {
  if (ids.length) {
    await db.block.deleteMany({ where: { OR: [{ blockerId: { in: ids } }, { blockedId: { in: ids } }] } });
    await db.savedHome.deleteMany({ where: { userId: { in: ids } } });
    await db.post.deleteMany({ where: { authorId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id).catch(() => undefined);
  }
  await db.$disconnect();
});

describe("no session", () => {
  test("every new route is 401", async () => {
    const s = new Session();
    expect((await s.json("/api/me", { name: "X" }, "PATCH")).status).toBe(401);
    expect((await s.json("/api/me/program-change", target(bscs26))).status).toBe(401);
    expect((await s.json("/api/me", { confirm: true }, "DELETE")).status).toBe(401);
    expect((await s.fetch("/api/trip/saved")).status).toBe(401);
    expect((await s.fetch("/api/trip/saved", { method: "DELETE" })).status).toBe(401);
  });
});

describe("GET /api/me (T-14 fields)", () => {
  test("adds department name, program and intake year", async () => {
    const a = await student("Aiza T14", bscs27);
    const body = await me(a);
    expect(body).toMatchObject({ departmentName: "Computer Science (UBIT)", program: { id: bscs27.programId, name: "BS Computer Science" }, intakeYear: 2027, batch: { label: "BSCS 2027" } });
  });
});

describe("PATCH /api/me (name)", () => {
  test("renames (trimmed) and returns SelfUser", async () => {
    const a = await student("Bano T14", bscs27);
    const res = await a.s.json("/api/me", { name: "  Bano Renamed " }, "PATCH");
    expect(res.status).toBe(200);
    expect((await res.json()).name).toBe("Bano Renamed");
    expect((await me(a)).name).toBe("Bano Renamed");
  });

  test("blank name → 400 with the field message", async () => {
    const a = await student("Chand T14", bscs27);
    const res = await a.s.json("/api/me", { name: "   " }, "PATCH");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({ code: "VALIDATION", fields: { name: "Enter your full name." } });
  });
});

describe("POST /api/me/program-change (BR-002)", () => {
  test("changes once, then 422 PROGRAM_LOCKED; old posts stay on the old wall", async () => {
    const a = await student("Dua T14", bscs27);
    const post = await db.post.create({ data: { scope: "BATCH", scopeId: bscs27.id, authorId: a.id, title: "t14 old post", body: "stays", tags: [] }, select: { id: true } });

    const res = await change(a, pharm24);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ batchChanged: true, batch: { id: pharm24.id }, department: { id: pharm24.departmentId }, departmentName: "Pharmacy", intakeYear: 2024 });
    const row = await db.user.findUniqueOrThrow({ where: { id: a.id }, select: { batchId: true, departmentId: true } });
    expect(row).toEqual({ batchId: pharm24.id, departmentId: pharm24.departmentId });
    expect((await db.post.findUniqueOrThrow({ where: { id: post.id }, select: { scopeId: true } })).scopeId).toBe(bscs27.id);

    const again = await change(a, bscs26);
    expect(again.status).toBe(422);
    expect((await again.json()).error).toEqual({ code: "PROGRAM_LOCKED", message: "You've used your one change. Contact the admin if something is wrong." });
    expect((await me(a)).batch.id).toBe(pharm24.id);
  });

  test("two changes at the same moment: exactly one wins", async () => {
    const a = await student("Esha T14", bscs27);
    const statuses = (await Promise.all([change(a, bscs26), change(a, pharm24)])).map((r) => r.status).sort();
    expect(statuses).toEqual([200, 422]);
  });

  test("a program of another department → 400, nothing changes", async () => {
    const a = await student("Fiza T14", bscs27);
    const res = await change(a, { departmentId: pharm24.departmentId, programId: bscs26.programId, intakeYear: 2026 });
    expect(res.status).toBe(400);
    expect((await me(a)).batchChanged).toBe(false);
  });

  test("choosing your current program → 400 and the change is not used up", async () => {
    const a = await student("Gul T14", bscs27);
    const res = await change(a, bscs27);
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toBe("That's already your program.");
    expect((await me(a)).batchChanged).toBe(false);
  });

  test("malformed body → 400", async () => {
    const a = await student("Hoor T14", bscs27);
    expect((await change(a, { departmentId: "x" })).status).toBe(400);
  });
});

describe("saved home (GET/DELETE /api/trip/saved)", () => {
  test("none → null; own home returned to the owner only; delete → null (repeat is harmless)", async () => {
    const a = await student("Iqra T14", bscs27);
    const b = await student("Javeria T14", bscs27);
    expect(await (await a.s.fetch("/api/trip/saved")).json()).toEqual({ home: null, departmentId: null });

    await db.savedHome.create({ data: { userId: a.id, lat: 24.93, lng: 67.09, label: "Gulshan-e-Iqbal, Block 13", departmentId: bscs27.departmentId } });
    expect(await (await a.s.fetch("/api/trip/saved")).json()).toEqual({ home: { lat: 24.93, lng: 67.09, label: "Gulshan-e-Iqbal, Block 13" }, departmentId: bscs27.departmentId });
    expect(await (await b.s.fetch("/api/trip/saved")).json()).toEqual({ home: null, departmentId: null });

    expect((await b.s.fetch("/api/trip/saved", { method: "DELETE" })).status).toBe(204);
    expect(await db.savedHome.count({ where: { userId: a.id } })).toBe(1);
    expect((await a.s.fetch("/api/trip/saved", { method: "DELETE" })).status).toBe(204);
    expect((await a.s.fetch("/api/trip/saved", { method: "DELETE" })).status).toBe(204);
    expect(await (await a.s.fetch("/api/trip/saved")).json()).toEqual({ home: null, departmentId: null });
  });
});

describe("DELETE /api/me (BR-023)", () => {
  test("without confirm → 400, account untouched", async () => {
    const a = await student("Kinza T14", bscs27);
    expect((await a.s.json("/api/me", {}, "DELETE")).status).toBe(400);
    expect((await a.s.fetch("/api/me")).status).toBe(200);
  });

  test("deletes: session dead, login refused, content stays as Removed user, private data gone", async () => {
    const a = await student("Laiba T14", bscs27);
    const mate = await student("Maha T14", bscs27);
    const other = await student("Nida T14", bscs27);
    const post = await db.post.create({ data: { scope: "BATCH", scopeId: bscs27.id, authorId: a.id, title: "t14 keep me", body: "body", tags: [] }, select: { id: true } });
    await db.savedHome.create({ data: { userId: a.id, lat: 24.9, lng: 67.1, label: "Home" } });
    await db.block.createMany({ data: [{ blockerId: a.id, blockedId: other.id }, { blockerId: other.id, blockedId: a.id }] });
    const oldCookie = a.s.cookieHeader(); // the DELETE response clears the jar, so keep a copy
    expect(oldCookie).toContain("auth-token");

    const res = await a.s.json("/api/me", { confirm: true }, "DELETE");
    expect(res.status).toBe(204);

    expect((await fetch(`${BASE_URL}/api/me`, { headers: { cookie: oldCookie } })).status).toBe(401);
    expect(a.s.hasSession()).toBe(false);
    expect((await new Session().json("/api/auth/login", { email: a.email, password: a.password })).status).toBe(401);

    const seen = await (await mate.s.fetch(`/api/posts/${post.id}`)).json();
    expect(seen.author).toMatchObject({ id: null, name: "Removed user" });

    const row = await db.user.findUniqueOrThrow({ where: { id: a.id }, select: { deletedAt: true, email: true, name: true } });
    expect(row.deletedAt).not.toBeNull();
    expect(row.email).toBe(`deleted-${a.id}@deleted.invalid`);
    expect(row.name).toBe("Removed user");
    expect(await db.savedHome.count({ where: { userId: a.id } })).toBe(0);
    expect(await db.block.count({ where: { OR: [{ blockerId: a.id }, { blockedId: a.id }] } })).toBe(0);
    const { data } = await service.auth.admin.getUserById(a.id);
    expect(data.user).toBeNull();
  });
});
