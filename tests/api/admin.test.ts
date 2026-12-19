import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-15 admin users API over HTTP against the running app: AC24 (admin only), AC22 (ban/unban),
// FR-004 (60 s signed voucher URL), search, status filters, report counts.
// Creates its own admin and students ("t15-…" with a unique surname) and removes everything afterwards.

const db = adminPrisma();
const service = serviceClient();
const PASSWORD = "t15-password-123";
const RUN = randomUUID().slice(0, 6);
const SURNAME = `Qv${RUN}`;
const ids: string[] = [];
const files: string[] = [];
// 1×1 transparent PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

type Account = { id: string; name: string; email: string; s: Session };

async function account(first: string, role: "STUDENT" | "ADMIN", batch?: { id: string; departmentId: string }): Promise<Account> {
  const email = `t15-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role } });
  if (error) throw error;
  ids.push(data.user.id);
  const name = `${first} ${SURNAME}`;
  await db.user.create({ data: { id: data.user.id, name, email, role, batchId: batch?.id ?? null, departmentId: batch?.departmentId ?? null } });
  const s = new Session();
  expect((await s.json("/api/auth/login", { email, password: PASSWORD })).status).toBe(200);
  return { id: data.user.id, name, email, s };
}

type Row = { id: string; name: string; email: string; status: string; reportCount: number } & Record<string, unknown>;
const list = async (params: Record<string, string> = {}) => {
  const res = await admin.s.fetch(`/api/admin/users?${new URLSearchParams({ q: SURNAME, ...params })}`);
  expect(res.status).toBe(200);
  return (await res.json()) as { items: Row[]; total: number; nextCursor: string | null };
};
const first = (rows: Row[]) => rows.map((r) => r.name.split(" ")[0]).sort();
const detail = async (id: string) => admin.s.fetch(`/api/admin/users/${id}`);

let admin: Account, asma: Account, basit: Account, cyra: Account;
let postId: string;

beforeAll(async () => {
  await assertServerUp();
  const b = await db.batch.findFirstOrThrow({ select: { id: true, program: { select: { departmentId: true } } }, orderBy: { id: "asc" } });
  const batch = { id: b.id, departmentId: b.program.departmentId };
  [admin, asma, basit, cyra] = await Promise.all([
    account("Admina", "ADMIN"),
    account("Asma", "STUDENT", batch),
    account("Basit", "STUDENT", batch),
    account("Cyra", "STUDENT", batch),
  ]);
  // Asma has a voucher (PNG) in the private bucket; Basit has a post that Cyra reported.
  const path = `t15/${asma.id}.png`;
  const up = await service.storage.from("vouchers").upload(path, PNG, { contentType: "image/png", upsert: true });
  if (up.error) throw up.error;
  files.push(path);
  await db.voucherUpload.create({ data: { userId: asma.id, filePath: path, mimeType: "image/png", sizeBytes: PNG.length } });
  postId = (await db.post.create({ data: { scope: "GENERAL", authorId: basit.id, title: "t15 post", body: "t15 body", tags: [] }, select: { id: true } })).id;
  await db.report.create({ data: { reporterId: cyra.id, postId } });
}, 120_000);

afterAll(async () => {
  if (files.length) await service.storage.from("vouchers").remove(files);
  if (ids.length) {
    await db.report.deleteMany({ where: { reporterId: { in: ids } } });
    await db.post.deleteMany({ where: { authorId: { in: ids } } });
    await db.voucherUpload.deleteMany({ where: { userId: { in: ids } } });
    await db.moderationAction.deleteMany({ where: { OR: [{ adminId: { in: ids } }, { targetId: { in: ids } }] } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
});

describe("admin only (AC24)", () => {
  test("a student gets 403 on every admin route; no session gets 401", async () => {
    const calls: [string, string][] = [
      ["GET", "/api/admin/users"],
      ["GET", `/api/admin/users/${basit.id}`],
      ["POST", `/api/admin/users/${basit.id}/ban`],
      ["POST", `/api/admin/users/${basit.id}/unban`],
    ];
    for (const [method, path] of calls) {
      const res = await asma.s.fetch(path, { method });
      expect(res.status, `${method} ${path}`).toBe(403);
      expect((await res.json()).error.code).toBe("FORBIDDEN");
      expect((await new Session().fetch(path, { method })).status, `anonymous ${method} ${path}`).toBe(401);
    }
    expect((await db.user.findUniqueOrThrow({ where: { id: basit.id }, select: { banned: true } })).banned).toBe(false);
  });
});

describe("GET /api/admin/users (S20)", () => {
  test("search by name or email: students only (never the admin), with email, report count, no home", async () => {
    const r = await list();
    expect(first(r.items)).toEqual(["Asma", "Basit", "Cyra"]);
    expect(r.total).toBe(3);
    const row = r.items.find((i) => i.id === asma.id)!;
    expect(Object.keys(row).sort()).toEqual(["batch", "createdAt", "department", "email", "id", "name", "reportCount", "status"]);
    expect(row).toMatchObject({ email: asma.email, status: "active", reportCount: 0 });
    expect(r.items.find((i) => i.id === basit.id)!.reportCount).toBe(1);
    expect(JSON.stringify(r)).not.toMatch(/home|savedHome|lat|lng|voucher/i);

    const byEmail = await admin.s.fetch(`/api/admin/users?${new URLSearchParams({ q: cyra.email.toUpperCase() })}`);
    expect(((await byEmail.json()) as { items: Row[] }).items.map((i) => i.id)).toEqual([cyra.id]);
  });

  test("status filter: reported; paging; a bad filter is 400", async () => {
    expect(first((await list({ status: "reported" })).items)).toEqual(["Basit"]);
    const page1 = await list({ limit: "2" });
    expect(page1.items).toHaveLength(2);
    expect(page1.nextCursor).toBe("2");
    const page2 = await list({ limit: "2", cursor: page1.nextCursor! });
    expect(page2.items).toHaveLength(1);
    expect(page2.nextCursor).toBeNull();
    expect((await admin.s.fetch("/api/admin/users?status=everyone")).status).toBe(400);
  });
});

describe("GET /api/admin/users/{id}", () => {
  test("detail with a 60 s signed voucher URL that serves the file (FR-004)", async () => {
    const res = await detail(asma.id);
    expect(res.status).toBe(200);
    const { user } = (await res.json()) as { user: Row & { voucher: { url: string; mimeType: string }; reports: unknown; bannedAt: unknown } };
    expect(user).toMatchObject({ id: asma.id, email: asma.email, status: "active", reports: { posts: 0, replies: 0 }, bannedAt: null });
    expect(user.voucher.mimeType).toBe("image/png");
    const file = await fetch(user.voucher.url);
    expect(file.status).toBe(200);
    expect(Buffer.from(await file.arrayBuffer()).equals(PNG)).toBe(true);
    const token = new URL(user.voucher.url).searchParams.get("token")!;
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { iat: number; exp: number };
    expect(claims.exp - claims.iat).toBe(60);
  });

  test("no voucher → null; report breakdown; the admin, unknown and malformed ids → 404", async () => {
    const { user } = (await (await detail(basit.id)).json()) as { user: { voucher: unknown; reports: unknown; reportCount: number } };
    expect(user).toMatchObject({ voucher: null, reports: { posts: 1, replies: 0 }, reportCount: 1 });
    expect((await detail(admin.id)).status).toBe(404);
    expect((await detail(randomUUID())).status).toBe(404);
    expect((await detail("not-a-uuid")).status).toBe(404);
  });
});

describe("ban and unban (AC22, BR-015)", () => {
  test("ban locks the student out at once and at login; content owner hidden; unban restores", async () => {
    expect((await cyra.s.fetch("/api/me")).status).toBe(200);
    const ban = await admin.s.fetch(`/api/admin/users/${cyra.id}/ban`, { method: "POST" });
    expect(ban.status).toBe(200);
    expect(await ban.json()).toEqual({ status: "banned" });

    // Existing session refused on the next request; new login refused.
    const me = await cyra.s.fetch("/api/me");
    expect(me.status).toBe(403);
    expect((await me.json()).error.code).toBe("BANNED");
    const login = await new Session().json("/api/auth/login", { email: cyra.email, password: PASSWORD });
    expect(login.status).toBe(403);
    expect((await login.json()).error.code).toBe("BANNED");

    // Other students no longer find them; the admin list shows Banned with the date.
    const people = await asma.s.fetch(`/api/people?${new URLSearchParams({ q: SURNAME })}`);
    expect(((await people.json()) as { items: Row[] }).items.map((i) => i.id)).not.toContain(cyra.id);
    expect(first((await list({ status: "banned" })).items)).toEqual(["Cyra"]);
    const { user } = (await (await detail(cyra.id)).json()) as { user: { status: string; bannedAt: string } };
    expect(user.status).toBe("banned");
    expect(Date.now() - Date.parse(user.bannedAt)).toBeLessThan(120_000);

    // Repeat ban is harmless and records nothing new; one BAN action recorded by this admin.
    expect((await admin.s.fetch(`/api/admin/users/${cyra.id}/ban`, { method: "POST" })).status).toBe(200);
    const actions = await db.moderationAction.findMany({ where: { targetId: cyra.id }, select: { action: true, adminId: true, targetType: true } });
    expect(actions).toEqual([{ action: "BAN", adminId: admin.id, targetType: "USER" }]);

    const unban = await admin.s.fetch(`/api/admin/users/${cyra.id}/unban`, { method: "POST" });
    expect(await unban.json()).toEqual({ status: "active" });
    expect((await new Session().json("/api/auth/login", { email: cyra.email, password: PASSWORD })).status).toBe(200);
    expect((await db.moderationAction.count({ where: { targetId: cyra.id, action: "UNBAN" } }))).toBe(1);
  });

  test("the admin account and unknown users can't be banned (404)", async () => {
    expect((await admin.s.fetch(`/api/admin/users/${admin.id}/ban`, { method: "POST" })).status).toBe(404);
    expect((await admin.s.fetch(`/api/admin/users/${randomUUID()}/ban`, { method: "POST" })).status).toBe(404);
  });
});
