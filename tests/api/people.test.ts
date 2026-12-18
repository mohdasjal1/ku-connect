import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-07 People API over HTTP against the running app: AC14 (blocked never listed), BR-003 / AC16
// (only name, department, batch + relation), relation values, filters, batch members.
// Creates its own students ("t07-…" with a unique surname) and removes them afterwards.

const db = adminPrisma();
const service = serviceClient();
const PASSWORD = "t07-password-123";
const RUN = randomUUID().slice(0, 6);
const SURNAME = `Zq${RUN}`; // unique, so searches only find this run's students
const ids: string[] = [];

type Student = { id: string; name: string; s: Session };
type Row = { id: string; name: string; relation: string; conversationId: string | null } & Record<string, unknown>;

async function student(first: string, batchId: string, departmentId: string): Promise<Student> {
  const email = `t07-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role: "STUDENT" } });
  if (error) throw error;
  ids.push(data.user.id);
  const name = `${first} ${SURNAME}`;
  await db.user.create({ data: { id: data.user.id, name, email, role: "STUDENT", batchId, departmentId } });
  const s = new Session();
  expect((await s.json("/api/auth/login", { email, password: PASSWORD })).status).toBe(200);
  return { id: data.user.id, name, s };
}

const people = async (who: Student, params: Record<string, string> = {}) => {
  const res = await who.s.fetch(`/api/people?${new URLSearchParams({ q: SURNAME, ...params })}`);
  expect(res.status).toBe(200);
  return (await res.json()) as { items: Row[]; total: number; nextCursor: string | null };
};
const members = async (who: Student, q = SURNAME) => {
  const res = await who.s.fetch(`/api/batch/members?${new URLSearchParams({ q })}`);
  expect(res.status).toBe(200);
  return (await res.json()) as { items: Row[]; total: number; batch: Record<string, unknown> | null };
};
const names = (rows: Row[]) => rows.map((r) => r.name.split(" ")[0]).sort();

let batchA: { id: string; departmentId: string; intakeYear: number };
let batchB: { id: string; departmentId: string; intakeYear: number };
let a: Student, b: Student, c: Student, d: Student, x: Student;

beforeAll(async () => {
  await assertServerUp();
  const batches = await db.batch.findMany({ select: { id: true, intakeYear: true, program: { select: { departmentId: true } } }, orderBy: { id: "asc" } });
  const first = batches[0];
  const other = batches.find((bb) => bb.program.departmentId !== first.program.departmentId) ?? batches[1];
  batchA = { id: first.id, departmentId: first.program.departmentId, intakeYear: first.intakeYear };
  batchB = { id: other.id, departmentId: other.program.departmentId, intakeYear: other.intakeYear };
  // a, b, c share batch A; d and x are in batch B.
  [a, b, c, d, x] = await Promise.all([
    student("Asma", batchA.id, batchA.departmentId),
    student("Basit", batchA.id, batchA.departmentId),
    student("Cyra", batchA.id, batchA.departmentId),
    student("Dawood", batchB.id, batchB.departmentId),
    student("Xenia", batchB.id, batchB.departmentId),
  ]);
}, 120_000);

afterAll(async () => {
  if (ids.length) {
    await db.conversation.deleteMany({ where: { OR: [{ userAId: { in: ids } }, { userBId: { in: ids } }] } });
    await db.block.deleteMany({ where: { OR: [{ blockerId: { in: ids } }, { blockedId: { in: ids } }] } });
    await db.requestLog.deleteMany({ where: { userId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
});

describe("GET /api/people (Discover, S13)", () => {
  test("finds students by name, A to Z, never yourself; only public fields (AC16)", async () => {
    const r = await people(a);
    expect(names(r.items)).toEqual(["Basit", "Cyra", "Dawood", "Xenia"]);
    expect(r.total).toBe(4);
    for (const row of r.items) {
      expect(Object.keys(row).sort()).toEqual(["batch", "conversationId", "department", "id", "name", "relation"]);
      expect(Object.keys(row.batch as object).sort()).toEqual(["id", "label"]);
      expect(Object.keys(row.department as object).sort()).toEqual(["id", "shortName"]);
      expect(row.relation).toBe("none");
    }
  });

  test("department and year filters", async () => {
    const byDept = await people(a, { departmentId: batchB.departmentId });
    expect(names(byDept.items)).toEqual(["Dawood", "Xenia"]);
    const byYear = await people(a, { year: String(batchB.intakeYear) });
    expect(byYear.items.every((r) => (r.batch as { label: string }).label.endsWith(String(batchB.intakeYear)))).toBe(true);
  });

  test("paging with limit and cursor", async () => {
    const page1 = await people(a, { limit: "2" });
    expect(page1.items).toHaveLength(2);
    expect(page1.nextCursor).toBe("2");
    const page2 = await people(a, { limit: "2", cursor: page1.nextCursor! });
    expect(names([...page1.items, ...page2.items])).toEqual(["Basit", "Cyra", "Dawood", "Xenia"]);
    expect(page2.nextCursor).toBeNull();
  });

  test("relation follows the conversation: request_sent / request_received / chat", async () => {
    const sent = await a.s.json("/api/conversations", { toUserId: d.id, body: "Hi Dawood" });
    expect(sent.status).toBe(201);
    const { conversation } = (await sent.json()) as { conversation: { id: string } };

    const fromA = (await people(a)).items.find((r) => r.id === d.id)!;
    expect([fromA.relation, fromA.conversationId]).toEqual(["request_sent", conversation.id]);
    const fromD = (await people(d)).items.find((r) => r.id === a.id)!;
    expect([fromD.relation, fromD.conversationId]).toEqual(["request_received", conversation.id]);

    expect((await d.s.fetch(`/api/conversations/${conversation.id}/accept`, { method: "POST" })).status).toBe(200);
    expect((await people(a)).items.find((r) => r.id === d.id)!.relation).toBe("chat");
  });

  test("AC14: after a block neither sees the other, in search or by id", async () => {
    expect((await x.s.json("/api/blocks", { userId: c.id })).status).toBe(201);
    expect(names((await people(x)).items)).not.toContain("Cyra");
    expect(names((await people(c)).items)).not.toContain("Xenia");
    expect((await c.s.fetch(`/api/people/${x.id}`)).status).toBe(404);
    expect((await x.s.fetch(`/api/people/${c.id}`)).status).toBe(404);
  });

  test("bad filters → 400; visitors → 401", async () => {
    expect((await a.s.fetch("/api/people?departmentId=pharmacy")).status).toBe(400);
    expect((await new Session().fetch("/api/people")).status).toBe(401);
  });
});

describe("GET /api/people/{id}", () => {
  test("one student with relation; unknown or malformed id → 404", async () => {
    const res = await a.s.fetch(`/api/people/${b.id}`);
    expect(res.status).toBe(200);
    const row = (await res.json()) as Row;
    expect([row.name, row.relation]).toEqual([b.name, "none"]);
    expect(Object.keys(row)).not.toContain("email");
    expect((await a.s.fetch(`/api/people/${randomUUID()}`)).status).toBe(404);
    expect((await a.s.fetch("/api/people/nope")).status).toBe(404);
    expect((await a.s.fetch(`/api/people/${a.id}`)).status).toBe(200); // yourself: relation "self"
  });
});

describe("GET /api/batch/members (S07)", () => {
  test("own batch only, includes you as 'self', with the batch header", async () => {
    const r = await members(a);
    expect(names(r.items)).toEqual(["Asma", "Basit", "Cyra"]);
    expect(r.items.find((row) => row.id === a.id)!.relation).toBe("self");
    expect(r.batch).toMatchObject({ id: batchA.id, intakeYear: batchA.intakeYear });
    expect(Object.keys(r.batch!).sort()).toEqual(["code", "departmentName", "departmentShortName", "id", "intakeYear", "label", "memberCount", "programName"]);
  });

  test("AC14: blocked batchmates are not listed", async () => {
    expect((await b.s.json("/api/blocks", { userId: a.id })).status).toBe(201);
    expect(names((await members(a)).items)).toEqual(["Asma", "Cyra"]);
    expect(names((await members(b)).items)).toEqual(["Basit", "Cyra"]);
  });
});
