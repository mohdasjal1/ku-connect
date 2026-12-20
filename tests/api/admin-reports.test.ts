import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-16 admin reports queue over HTTP against the running app: AC24 (admin only), AC23 (removed content
// disappears for everyone), FR-036 (queue grouped per item with a count; dismiss), D-225 (points, idempotence).
// Creates its own admin and students ("t16-…" with a unique surname) and removes everything afterwards.

const db = adminPrisma();
const service = serviceClient();
const PASSWORD = "t16-password-123";
const RUN = randomUUID().slice(0, 6);
const SURNAME = `Rq${RUN}`;
const ids: string[] = [];

type Account = { id: string; name: string; s: Session };

async function account(first: string, role: "STUDENT" | "ADMIN", batch?: { id: string; departmentId: string }): Promise<Account> {
  const email = `t16-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role } });
  if (error) throw error;
  ids.push(data.user.id);
  const name = `${first} ${SURNAME}`;
  await db.user.create({ data: { id: data.user.id, name, email, role, batchId: batch?.id ?? null, departmentId: batch?.departmentId ?? null } });
  const s = new Session();
  expect((await s.json("/api/auth/login", { email, password: PASSWORD })).status).toBe(200);
  return { id: data.user.id, name, s };
}

type Item = {
  targetType: "post" | "reply";
  targetId: string;
  postId: string;
  wall: { scope: string; id: string | null; name: string };
  excerpt: string;
  author: { id: string; name: string; department: unknown; batch: unknown; status: string };
  count: number;
  createdAt: string;
  lastReportedAt: string;
  status: "open" | "removed" | "dismissed";
};
type Queue = { items: Item[]; openCount: number };

let admin: Account, asma: Account, basit: Account, cyra: Account, dawood: Account;

const queue = async (status: "open" | "resolved"): Promise<Queue> => {
  const res = await admin.s.fetch(`/api/admin/reports?status=${status}`);
  expect(res.status).toBe(200);
  return (await res.json()) as Queue;
};
/** Only this run's items (the shared database may hold other reports). */
const mine = (q: Queue) => q.items.filter((i) => i.author.name.endsWith(SURNAME));
const find = (q: Queue, targetId: string) => q.items.find((i) => i.targetId === targetId);
const act = (targetType: "post" | "reply", id: string, action: "remove" | "dismiss", who: Account = admin) =>
  who.s.fetch(`/api/admin/reports/${targetType}/${id}/${action}`, { method: "POST" });
const report = async (who: Account, targetType: "post" | "reply", targetId: string) =>
  expect((await who.s.json("/api/reports", { targetType, targetId })).status).toBe(201);
const points = async (id: string) => (await db.user.findUniqueOrThrow({ where: { id }, select: { points: true } })).points;

async function post(author: Account, title: string, isQuestion = false) {
  const res = await author.s.json("/api/posts", { scope: "general", scopeId: null, title, body: `${title} body`, tags: [], isQuestion });
  expect(res.status, `create post ${title}`).toBe(201);
  return ((await res.json()) as { id: string }).id;
}
async function reply(author: Account, postId: string, body: string, parentReplyId?: string) {
  const res = await author.s.json(`/api/posts/${postId}/replies`, { body, ...(parentReplyId ? { parentReplyId } : {}) });
  expect(res.status, `reply ${body}`).toBe(201);
  return ((await res.json()) as { id: string }).id;
}
const vote = async (who: Account, targetType: "post" | "reply", targetId: string) =>
  expect((await who.s.json("/api/votes", { targetType, targetId }, "PUT")).status).toBe(200);

beforeAll(async () => {
  await assertServerUp();
  const b = await db.batch.findFirstOrThrow({ select: { id: true, program: { select: { departmentId: true } } }, orderBy: { id: "asc" } });
  const batch = { id: b.id, departmentId: b.program.departmentId };
  [admin, asma, basit, cyra, dawood] = await Promise.all([
    account("Admina", "ADMIN"),
    account("Asma", "STUDENT", batch),
    account("Basit", "STUDENT", batch),
    account("Cyra", "STUDENT", batch),
    account("Dawood", "STUDENT", batch),
  ]);
}, 120_000);

afterAll(async () => {
  if (ids.length) {
    await db.report.deleteMany({ where: { reporterId: { in: ids } } });
    await db.vote.deleteMany({ where: { userId: { in: ids } } });
    await db.post.updateMany({ where: { authorId: { in: ids } }, data: { acceptedReplyId: null } });
    await db.reply.deleteMany({ where: { authorId: { in: ids } } });
    await db.post.deleteMany({ where: { authorId: { in: ids } } });
    await db.moderationAction.deleteMany({ where: { adminId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
});

describe("admin only (AC24)", () => {
  test("a student gets 403 on every reports route; no session gets 401", async () => {
    const id = randomUUID();
    const calls: [string, string][] = [
      ["GET", "/api/admin/reports?status=open"],
      ["POST", `/api/admin/reports/post/${id}/remove`],
      ["POST", `/api/admin/reports/reply/${id}/dismiss`],
    ];
    for (const [method, path] of calls) {
      const res = await asma.s.fetch(path, { method });
      expect(res.status, `${method} ${path}`).toBe(403);
      expect((await res.json()).error.code).toBe("FORBIDDEN");
      expect((await new Session().fetch(path, { method })).status, `anonymous ${method} ${path}`).toBe(401);
    }
  });

  test("bad tab, target type or id: 400 / 404", async () => {
    expect((await admin.s.fetch("/api/admin/reports?status=everything")).status).toBe(400);
    expect((await act("post", "not-a-uuid", "remove")).status).toBe(404);
    expect((await admin.s.fetch(`/api/admin/reports/message/${randomUUID()}/remove`, { method: "POST" })).status).toBe(404);
    expect((await act("reply", randomUUID(), "dismiss")).status).toBe(404);
  });
});

describe("GET /api/admin/reports (S21)", () => {
  test("one item per reported post or reply with its count, wall, excerpt and author; most reports first", async () => {
    const postId = await post(basit, "t16 selling papers");
    const replyId = await reply(asma, postId, "t16 rude reply");
    await report(cyra, "reply", replyId);
    await report(dawood, "reply", replyId);
    await report(cyra, "post", postId);

    const q = await queue("open");
    const items = mine(q);
    expect(items.map((i) => [i.targetType, i.count])).toEqual([
      ["reply", 2],
      ["post", 1],
    ]);
    expect(q.openCount).toBeGreaterThanOrEqual(2);
    const r = find(q, replyId)!;
    expect(r).toMatchObject({ postId, excerpt: "t16 rude reply", status: "open", wall: { scope: "general", id: null, name: "General" } });
    expect(r.author).toMatchObject({ id: asma.id, name: asma.name, status: "active" });
    expect(Object.keys(r.author).sort()).toEqual(["batch", "department", "id", "name", "status"]);
    expect(find(q, postId)!.excerpt).toBe("t16 selling papers: t16 selling papers body");
    // Admin view, still no private data of the author (no email, voucher or home).
    expect(JSON.stringify(q)).not.toMatch(/@example\.com|voucher|savedHome|"lat"|"lng"/i);
    expect(mine(await queue("resolved")).filter((i) => [postId, replyId].includes(i.targetId))).toEqual([]);
  });
});

describe("remove (AC23)", () => {
  test("a removed post disappears for everyone, its reports close as removed, its points go back", async () => {
    const postId = await post(basit, "t16 spam post");
    const replyId = await reply(asma, postId, "t16 reply under spam");
    await vote(cyra, "post", postId);
    await vote(cyra, "reply", replyId);
    await report(cyra, "post", postId);
    await report(dawood, "reply", replyId);
    const [basitBefore, asmaBefore] = [await points(basit.id), await points(asma.id)];

    const res = await act("post", postId, "remove");
    expect(res.status).toBe(204);

    // Gone for the author, other students and the admin; the reply under it too.
    for (const who of [basit, cyra, admin]) expect((await who.s.fetch(`/api/posts/${postId}`)).status).toBe(404);
    const wall = (await (await cyra.s.fetch("/api/walls/general/posts?q=t16%20spam")).json()) as { items: { id: string }[] };
    expect(wall.items.map((i) => i.id)).not.toContain(postId);
    expect((await cyra.s.json("/api/votes", { targetType: "reply", targetId: replyId }, "PUT")).status).toBe(404);

    // Points the post and its reply earned are taken back (D-218, D-225).
    expect(await points(basit.id)).toBe(basitBefore - 2);
    expect(await points(asma.id)).toBe(asmaBefore - 2);

    // Both items leave Open and show in Resolved as removed; one REMOVE_POST action.
    expect(find(await queue("open"), postId)).toBeUndefined();
    expect(find(await queue("open"), replyId)).toBeUndefined();
    const resolved = await queue("resolved");
    expect(find(resolved, postId)).toMatchObject({ status: "removed", count: 1 });
    expect(find(resolved, replyId)).toMatchObject({ status: "removed", count: 1 });
    const actions = await db.moderationAction.findMany({ where: { targetId: postId }, select: { action: true, adminId: true, targetType: true } });
    expect(actions).toEqual([{ action: "REMOVE_POST", adminId: admin.id, targetType: "POST" }]);

    // Idempotent: again → 204, nothing new recorded, points unchanged.
    expect((await act("post", postId, "remove")).status).toBe(204);
    expect(await db.moderationAction.count({ where: { targetId: postId } })).toBe(1);
    expect(await points(basit.id)).toBe(basitBefore - 2);
  });

  test("a removed accepted reply takes its children with it, stops being the answer and loses its +10", async () => {
    const postId = await post(basit, "t16 question", true);
    const replyId = await reply(asma, postId, "t16 accepted but abusive");
    const childId = await reply(dawood, postId, "t16 child", replyId);
    const keepId = await reply(cyra, postId, "t16 fine reply");
    expect((await basit.s.json(`/api/posts/${postId}/accepted-reply`, { replyId }, "PUT")).status).toBe(200);
    await vote(cyra, "reply", replyId);
    await report(cyra, "reply", replyId);
    await report(cyra, "reply", childId);
    const asmaBefore = await points(asma.id);

    expect((await act("reply", replyId, "remove")).status).toBe(204);
    expect(await points(asma.id)).toBe(asmaBefore - 10 - 2);

    const detail = (await (await cyra.s.fetch(`/api/posts/${postId}`)).json()) as {
      acceptedReplyId: string | null;
      answered: boolean;
      replyCount: number;
      replies: { id: string }[];
    };
    expect(detail).toMatchObject({ acceptedReplyId: null, answered: false, replyCount: 1 });
    expect(detail.replies.map((r) => r.id)).toEqual([keepId]);
    expect(find(await queue("open"), childId)).toBeUndefined();
    expect(find(await queue("resolved"), childId)).toMatchObject({ status: "removed" });
    // The asker may accept another answer again.
    expect((await basit.s.json(`/api/posts/${postId}/accepted-reply`, { replyId: keepId }, "PUT")).status).toBe(200);
  });
});

describe("dismiss (FR-036)", () => {
  test("dismiss closes the open reports, keeps the content; a new reporter puts it back with a fresh count", async () => {
    const postId = await post(basit, "t16 harmless post");
    await report(cyra, "post", postId);
    await report(dawood, "post", postId);

    expect((await act("post", postId, "dismiss")).status).toBe(204);
    expect((await cyra.s.fetch(`/api/posts/${postId}`)).status).toBe(200);
    expect(find(await queue("open"), postId)).toBeUndefined();
    expect(find(await queue("resolved"), postId)).toMatchObject({ status: "dismissed", count: 2 });
    expect(await db.moderationAction.count({ where: { targetId: postId, action: "DISMISS_REPORT" } })).toBe(1);

    // Same student can't report again (Q-13); nothing open → a second dismiss records nothing.
    expect((await cyra.s.json("/api/reports", { targetType: "post", targetId: postId })).status).toBe(409);
    expect((await act("post", postId, "dismiss")).status).toBe(204);
    expect(await db.moderationAction.count({ where: { targetId: postId, action: "DISMISS_REPORT" } })).toBe(1);

    await report(asma, "post", postId);
    expect(find(await queue("open"), postId)).toMatchObject({ count: 1, status: "open" });
    expect(find(await queue("resolved"), postId)).toBeUndefined();
  });

  test("content its author deleted leaves the queue by itself", async () => {
    const postId = await post(basit, "t16 deleted by author");
    await report(cyra, "post", postId);
    expect((await basit.s.fetch(`/api/posts/${postId}`, { method: "DELETE" })).status).toBe(204);
    expect(find(await queue("open"), postId)).toBeUndefined();
    expect((await act("post", postId, "dismiss")).status).toBe(404);
  });
});
