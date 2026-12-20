import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { assertServerUp, type Session } from "./client";
import { adminSession, cleanup, createStudent, db, points, type Student } from "./walls-fixtures";

// T-05 acceptance tests over HTTP against the running app (see vitest.api.config.mts).
// A and B share a batch (BSCS 2027, UBIT); C is in Pharmacy; D is A's batchmate who gets banned.
// Every post carries this run's tag so lists can be isolated from other content on the shared walls.

const RUN = randomUUID().slice(0, 8);
const TAG = `t05${RUN}`;

let A: Student, B: Student, C: Student, D: Student;
let admin: Session;

beforeAll(async () => {
  await assertServerUp();
  A = await createStudent("Test Ayesha", "bscs2027");
  B = await createStudent("Test Bilal", "bscs2027");
  C = await createStudent("Test Chand", "pharmd2024");
  D = await createStudent("Test Danish", "bscs2027");
  admin = await adminSession();
});

afterAll(cleanup);

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function call(session: Session, path: string, method = "GET", body?: unknown): Promise<{ status: number; body: Json }> {
  const res = body === undefined ? await session.fetch(path, { method }) : await session.json(path, body, method);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : {} };
}

async function newPost(s: Student, over: Json = {}): Promise<Json> {
  const res = await call(s.session, "/api/posts", "POST", {
    scope: "batch",
    scopeId: s.batchId,
    title: `Post ${RUN}`,
    body: "Body text",
    tags: [TAG],
    ...over,
  });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body;
}

const batchWall = (s: Student, query = `tag=${TAG}`) => `/api/walls/batch/${s.batchId}/posts?${query}`;
const deptWall = (s: Student, query = `tag=${TAG}`) => `/api/walls/department/${s.departmentId}/posts?${query}`;

describe("posts", () => {
  test("AC4 own batch and department walls 200, other department and batch 403 NO_ACCESS", async () => {
    expect((await call(A.session, batchWall(A))).status).toBe(200);
    expect((await call(A.session, deptWall(A))).status).toBe(200);
    expect((await call(A.session, `/api/walls/general/posts?tag=${TAG}`)).status).toBe(200);

    const dept = await call(C.session, deptWall(A));
    expect(dept.status).toBe(403);
    expect(dept.body.error.code).toBe("NO_ACCESS");
    expect((await call(C.session, batchWall(A))).body.error.code).toBe("NO_ACCESS");
  });

  test("wall header: name, member count, department and program", async () => {
    const { body } = await call(A.session, batchWall(A));
    expect(body.wall).toMatchObject({ scope: "batch", id: A.batchId, name: "BSCS 2027", program: { name: "BS Computer Science" } });
    expect(body.wall.department).toMatchObject({ id: A.departmentId, shortName: "UBIT", name: "Computer Science (UBIT)" });
    expect(body.wall.memberCount).toBeGreaterThanOrEqual(3);
    const general = await call(A.session, `/api/walls/general/posts?tag=${TAG}`);
    expect(general.body.wall).toMatchObject({ scope: "general", id: null, name: "General", department: null, program: null });
  });

  test("admin reads any wall but cannot post (D-219)", async () => {
    expect((await call(admin, deptWall(A))).status).toBe(200);
    expect((await call(admin, deptWall(C))).status).toBe(200);
    const res = await call(admin, "/api/posts", "POST", { scope: "general", title: "Admin", body: "x" });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  test("unknown scope, missing or non-uuid scopeId, unknown wall id → 404", async () => {
    expect((await call(A.session, "/api/walls/faculty/posts")).status).toBe(404);
    expect((await call(A.session, "/api/walls/batch/posts")).status).toBe(404);
    expect((await call(A.session, "/api/walls/batch/abc/posts")).status).toBe(404);
    expect((await call(A.session, `/api/walls/general/${A.batchId}/posts`)).status).toBe(404);
    expect((await call(admin, `/api/walls/department/${randomUUID()}/posts`)).status).toBe(404);
  });

  test("signed out → 401", async () => {
    const { Session } = await import("./client");
    expect((await call(new Session(), batchWall(A))).status).toBe(401);
  });

  test("AC5 created post appears first for the author and for a batchmate", async () => {
    const post = await newPost(A, { title: `Hello ${RUN}`, tags: [TAG, "#Intro"] });
    expect(post).toMatchObject({ isOwn: true, title: `Hello ${RUN}`, tags: [TAG, "intro"], isQuestion: false, answered: false, voteCount: 0 });
    expect(post.wall).toEqual({ scope: "batch", id: A.batchId, name: "BSCS 2027" });

    const mine = await call(A.session, batchWall(A, `tag=${TAG}&sort=newest`));
    expect(mine.body.items[0].id).toBe(post.id);
    const theirs = await call(B.session, batchWall(B, `tag=${TAG}&sort=newest`));
    expect(theirs.body.items[0]).toMatchObject({ id: post.id, isOwn: false, viewerVoted: false });
    expect(Object.keys(theirs.body.items[0].author).sort()).toEqual(["batch", "department", "id", "name", "points"]);
    expect(JSON.stringify(theirs.body)).not.toMatch(/@example\.com|email/i);
  });

  test("validation: missing title, too many tags, another batch's wall", async () => {
    const noTitle = await call(A.session, "/api/posts", "POST", { scope: "batch", scopeId: A.batchId, title: " ", body: "x" });
    expect(noTitle.status).toBe(400);
    expect(noTitle.body.error).toMatchObject({ code: "VALIDATION", fields: { title: "Add a title. Every post needs one." } });

    const tags = await call(A.session, "/api/posts", "POST", { scope: "general", title: "t", body: "x", tags: ["a", "b", "c", "d"] });
    expect(tags.status).toBe(400);
    expect(tags.body.error.fields.tags).toBe("Use up to 3 tags.");

    const other = await call(A.session, "/api/posts", "POST", { scope: "batch", scopeId: C.batchId, title: "t", body: "x" });
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe("NO_ACCESS");

    const unknown = await call(A.session, "/api/posts", "POST", { scope: "department", scopeId: randomUUID(), title: "t", body: "x" });
    expect(unknown.status).toBe(404);
  });

  test("AC9 search by title word and by tag, tag filter, no results", async () => {
    const word = `zeb${RUN}`;
    const byTitle = await newPost(A, { scope: "general", scopeId: null, title: `Where is the ${word.toUpperCase()} lab?`, tags: [TAG] });
    const byTag = await newPost(B, { scope: "general", scopeId: null, title: "Different title", tags: [TAG, word] });

    const q = await call(A.session, `/api/walls/general/posts?q=${word}`);
    expect(q.body.items.map((p: Json) => p.id).sort()).toEqual([byTitle.id, byTag.id].sort());

    const t = await call(A.session, `/api/walls/general/posts?tag=${word}`);
    expect(t.body.items.map((p: Json) => p.id)).toEqual([byTag.id]);

    const none = await call(A.session, `/api/walls/general/posts?q=nothing-${RUN}`);
    expect(none.status).toBe(200);
    expect(none.body).toMatchObject({ items: [], nextCursor: null });
  });

  test("search treats % and _ literally", async () => {
    await newPost(A, { title: `Literal ${RUN}` });
    for (const wildcard of ["%25", "_"]) {
      const res = await call(A.session, batchWall(A, `tag=${TAG}&q=${wildcard}`));
      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
    }
  });

  test("sort=top orders by votes", async () => {
    const tag = `top${RUN}`;
    const low = await newPost(A, { tags: [tag] });
    const high = await newPost(A, { tags: [tag] });
    await db.vote.createMany({ data: [{ userId: B.id, postId: high.id }, { userId: D.id, postId: high.id }, { userId: B.id, postId: low.id }] });
    const res = await call(B.session, batchWall(A, `tag=${tag}&sort=top`));
    expect(res.body.items.map((p: Json) => [p.id, p.voteCount, p.viewerVoted])).toEqual([
      [high.id, 2, true],
      [low.id, 1, true],
    ]);
  });

  test("pagination: limit and nextCursor, no duplicates (newest and top)", async () => {
    const tag = `pg${RUN}`;
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push((await newPost(A, { tags: [tag], title: `Page ${i}` })).id);
    for (const sort of ["newest", "top"]) {
      const first = await call(A.session, batchWall(A, `tag=${tag}&sort=${sort}&limit=2`));
      expect(first.body.items).toHaveLength(2);
      expect(first.body.nextCursor).toEqual(expect.any(String));
      const second = await call(A.session, batchWall(A, `tag=${tag}&sort=${sort}&limit=2&cursor=${first.body.nextCursor}`));
      expect(second.body.items).toHaveLength(1);
      expect(second.body.nextCursor).toBeNull();
      const seen = [...first.body.items, ...second.body.items].map((p: Json) => p.id);
      expect(seen.sort()).toEqual([...ids].sort());
    }
    expect((await call(A.session, batchWall(A, "cursor=garbage"))).status).toBe(400);
    expect((await call(A.session, batchWall(A, "limit=51"))).status).toBe(400);
  });

  test("GET /api/posts/{id} returns the post with replies and wall name", async () => {
    const post = await newPost(A, { scope: "department", scopeId: A.departmentId, isQuestion: true });
    const res = await call(B.session, `/api/posts/${post.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: post.id, body: "Body text", isQuestion: true, replies: [], isOwn: false });
    expect(res.body.wall).toEqual({ scope: "department", id: A.departmentId, name: "Computer Science (UBIT)" });
    expect((await call(C.session, `/api/posts/${post.id}`)).body.error.code).toBe("NO_ACCESS");
    expect((await call(admin, `/api/posts/${post.id}`)).status).toBe(200);
  });

  test("404 for malformed or unknown post id", async () => {
    expect((await call(A.session, "/api/posts/abc")).status).toBe(404);
    expect((await call(A.session, `/api/posts/${randomUUID()}`)).status).toBe(404);
    expect((await call(A.session, "/api/posts/abc", "PATCH", { title: "x" })).status).toBe(404);
    expect((await call(A.session, "/api/posts/abc", "DELETE")).status).toBe(404);
  });

  test("PATCH by the author 200; by another student 403 FORBIDDEN; scope cannot change", async () => {
    const post = await newPost(A);
    const ok = await call(A.session, `/api/posts/${post.id}`, "PATCH", { title: `Edited ${RUN}`, tags: [TAG, "edited"], scope: "general" });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ title: `Edited ${RUN}`, tags: [TAG, "edited"], wall: { scope: "batch" } });
    const other = await call(B.session, `/api/posts/${post.id}`, "PATCH", { title: "Hijack" });
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe("FORBIDDEN");
    expect((await call(A.session, `/api/posts/${post.id}`, "PATCH", {})).status).toBe(400);
  });

  test("BR-012 answered question: delete → 422 HAS_ACCEPTED_ANSWER; un-flagging question → 422", async () => {
    const post = await newPost(A, { isQuestion: true });
    const reply = await db.reply.create({ data: { postId: post.id, authorId: B.id, body: "Answer" } });
    await db.post.update({ where: { id: post.id }, data: { acceptedReplyId: reply.id } });

    const del = await call(A.session, `/api/posts/${post.id}`, "DELETE");
    expect(del.status).toBe(422);
    expect(del.body.error.code).toBe("HAS_ACCEPTED_ANSWER");
    const flag = await call(A.session, `/api/posts/${post.id}`, "PATCH", { isQuestion: false });
    expect(flag.status).toBe(422);
    expect(flag.body.error.code).toBe("HAS_ACCEPTED_ANSWER");
    expect((await call(A.session, `/api/posts/${post.id}`, "PATCH", { body: "Still editable" })).status).toBe(200);
  });

  test("BR-013 delete cascades replies and takes back vote points (D-218)", async () => {
    const before = { a: await points(A.id), b: await points(B.id) };
    const post = await newPost(A);
    const reply = await db.reply.create({ data: { postId: post.id, authorId: B.id, body: "Reply" } });
    await db.vote.createMany({ data: [{ userId: B.id, postId: post.id }, { userId: D.id, postId: post.id }, { userId: A.id, replyId: reply.id }] });
    await db.user.update({ where: { id: A.id }, data: { points: { increment: 4 } } });
    await db.user.update({ where: { id: B.id }, data: { points: { increment: 2 } } });

    expect((await call(B.session, `/api/posts/${post.id}`, "DELETE")).status).toBe(403);
    const res = await call(A.session, `/api/posts/${post.id}`, "DELETE");
    expect(res.status).toBe(204);
    expect(await db.reply.count({ where: { postId: post.id } })).toBe(0);
    expect(await db.post.count({ where: { id: post.id } })).toBe(0);
    expect({ a: await points(A.id), b: await points(B.id) }).toEqual(before);
  });

  test("removed post → 404 'This post was removed.' and hidden from the list", async () => {
    const post = await newPost(A, { tags: [`rm${RUN}`] });
    await db.post.update({ where: { id: post.id }, data: { removedAt: new Date() } });
    const res = await call(A.session, `/api/posts/${post.id}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: "NOT_FOUND", message: "This post was removed." });
    expect((await call(A.session, batchWall(A, `tag=rm${RUN}`))).body.items).toEqual([]);
  });

  test("BR-015 banned author shown as Removed user with 0 points", async () => {
    const post = await newPost(D, { tags: [`ban${RUN}`] });
    await db.user.update({ where: { id: D.id }, data: { banned: true, points: 7 } });
    const res = await call(A.session, batchWall(A, `tag=ban${RUN}`));
    expect(res.body.items[0]).toMatchObject({ id: post.id });
    expect(res.body.items[0].author).toEqual({ id: null, name: "Removed user", department: null, batch: null, points: 0 });
    await db.user.update({ where: { id: D.id }, data: { banned: false, points: 0 } });
  });
});

async function newReply(s: Student, postId: string, body: Json = {}): Promise<Json> {
  const res = await call(s.session, `/api/posts/${postId}/replies`, "POST", { body: `Reply ${RUN}`, ...body });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body;
}

describe("replies", () => {
  test("AC6 reply and reply-to-reply 201, third level 422 MAX_DEPTH", async () => {
    const post = await newPost(A);
    const r1 = await newReply(B, post.id);
    expect(r1).toMatchObject({ parentReplyId: null, isOwn: true, isAccepted: false, voteCount: 0, children: [], body: `Reply ${RUN}` });
    expect(Object.keys(r1.author).sort()).toEqual(["batch", "department", "id", "name", "points"]);
    const c1 = await newReply(A, post.id, { parentReplyId: r1.id });
    expect(c1.parentReplyId).toBe(r1.id);
    const third = await call(B.session, `/api/posts/${post.id}/replies`, "POST", { body: "Too deep", parentReplyId: c1.id });
    expect(third.status).toBe(422);
    expect(third.body.error.code).toBe("MAX_DEPTH");
  });

  test("GET post shows the nested tree, oldest first", async () => {
    const post = await newPost(A);
    const r1 = await newReply(B, post.id, { body: "first" });
    const r2 = await newReply(A, post.id, { body: "second" });
    const c1 = await newReply(A, post.id, { body: "child", parentReplyId: r1.id });
    const { body } = await call(B.session, `/api/posts/${post.id}`);
    expect(body.replyCount).toBe(3);
    expect(body.replies.map((r: Json) => [r.id, r.children.map((c: Json) => c.id)])).toEqual([
      [r1.id, [c1.id]],
      [r2.id, []],
    ]);
    expect(body.replies[0]).toMatchObject({ isOwn: true });
    expect(body.replies[1]).toMatchObject({ isOwn: false });
  });

  test("validation and access: body over 1000, other department, parent from another post, removed post, admin", async () => {
    const post = await newPost(A, { scope: "department", scopeId: A.departmentId });
    const long = await call(B.session, `/api/posts/${post.id}/replies`, "POST", { body: "a".repeat(1001) });
    expect(long.status).toBe(400);
    expect(long.body.error.code).toBe("VALIDATION");

    const other = await call(C.session, `/api/posts/${post.id}/replies`, "POST", { body: "hi" });
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe("NO_ACCESS");

    const elsewhere = await newReply(B, (await newPost(A)).id);
    const wrongParent = await call(B.session, `/api/posts/${post.id}/replies`, "POST", { body: "hi", parentReplyId: elsewhere.id });
    expect(wrongParent.status).toBe(404);

    expect((await call(admin, `/api/posts/${post.id}/replies`, "POST", { body: "hi" })).body.error.code).toBe("FORBIDDEN");

    await db.post.update({ where: { id: post.id }, data: { removedAt: new Date() } });
    expect((await call(B.session, `/api/posts/${post.id}/replies`, "POST", { body: "hi" })).status).toBe(404);
    expect((await call(B.session, "/api/posts/abc/replies", "POST", { body: "hi" })).status).toBe(404);
  });

  test("edit and delete: author only", async () => {
    const post = await newPost(A);
    const r1 = await newReply(B, post.id);
    const edited = await call(B.session, `/api/replies/${r1.id}`, "PATCH", { body: "Edited" });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ id: r1.id, body: "Edited" });
    expect((await call(A.session, `/api/replies/${r1.id}`, "PATCH", { body: "Hijack" })).body.error.code).toBe("FORBIDDEN");
    expect((await call(A.session, `/api/replies/${r1.id}`, "DELETE")).status).toBe(403);
    expect((await call(B.session, `/api/replies/${r1.id}`, "PATCH", { body: "" })).status).toBe(400);
    expect((await call(B.session, "/api/replies/abc", "DELETE")).status).toBe(404);
    expect((await call(B.session, `/api/replies/${r1.id}`, "DELETE")).status).toBe(204);
    expect((await call(B.session, `/api/replies/${r1.id}`, "PATCH", { body: "gone" })).status).toBe(404);
  });

  test("delete reply with children, votes and accepted: children gone, points taken back, post unanswered (D-218)", async () => {
    const post = await newPost(A, { isQuestion: true });
    const r1 = await newReply(B, post.id);
    const c1 = await newReply(D, post.id, { parentReplyId: r1.id });
    const before = { b: await points(B.id), d: await points(D.id) };
    await db.vote.createMany({ data: [{ userId: A.id, replyId: r1.id }, { userId: B.id, replyId: c1.id }] });
    await db.post.update({ where: { id: post.id }, data: { acceptedReplyId: r1.id } });
    await db.user.update({ where: { id: B.id }, data: { points: { increment: 12 } } });
    await db.user.update({ where: { id: D.id }, data: { points: { increment: 2 } } });

    expect((await call(B.session, `/api/replies/${r1.id}`, "DELETE")).status).toBe(204);
    expect(await db.reply.count({ where: { id: { in: [r1.id, c1.id] } } })).toBe(0);
    expect({ b: await points(B.id), d: await points(D.id) }).toEqual(before);
    const { body } = await call(A.session, `/api/posts/${post.id}`);
    expect(body).toMatchObject({ answered: false, acceptedReplyId: null, replies: [], replyCount: 0 });
  });
});

const vote = (s: Student | Session, targetType: string, targetId: string) =>
  call("session" in s ? s.session : s, "/api/votes", "PUT", { targetType, targetId });
const accept = (s: Student, postId: string, replyId: string) =>
  call(s.session, `/api/posts/${postId}/accepted-reply`, "PUT", { replyId });

describe("votes and accept", () => {
  test("AC7 upvote another student's post: voted, +2; tap again: removed, points back", async () => {
    const post = await newPost(A);
    const before = await points(A.id);
    const on = await vote(B, "post", post.id);
    expect(on.status).toBe(200);
    expect(on.body).toEqual({ voted: true, count: 1 });
    expect(await points(A.id)).toBe(before + 2);
    expect((await call(B.session, `/api/posts/${post.id}`)).body).toMatchObject({ viewerVoted: true, voteCount: 1 });
    expect((await vote(D, "post", post.id)).body).toEqual({ voted: true, count: 2 });
    expect((await vote(B, "post", post.id)).body).toEqual({ voted: false, count: 1 });
    expect(await points(A.id)).toBe(before + 2);
    expect((await vote(D, "post", post.id)).body).toEqual({ voted: false, count: 0 });
    expect(await points(A.id)).toBe(before);
  });

  test("AC7 upvote a reply toggles too", async () => {
    const post = await newPost(A);
    const reply = await newReply(B, post.id);
    const before = await points(B.id);
    expect((await vote(A, "reply", reply.id)).body).toEqual({ voted: true, count: 1 });
    expect(await points(B.id)).toBe(before + 2);
    const tree = (await call(A.session, `/api/posts/${post.id}`)).body.replies;
    expect(tree[0]).toMatchObject({ viewerVoted: true, voteCount: 1 });
    expect((await vote(A, "reply", reply.id)).body).toEqual({ voted: false, count: 0 });
    expect(await points(B.id)).toBe(before);
  });

  test("own content → 422 OWN_CONTENT (BR-010)", async () => {
    const post = await newPost(A);
    const reply = await newReply(A, post.id);
    for (const [type, id] of [["post", post.id], ["reply", reply.id]]) {
      const res = await vote(A, type, id);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("OWN_CONTENT");
    }
  });

  test("access and input: other department 403, malformed 400, unknown 404, removed 404, admin 403", async () => {
    const dept = await newPost(A, { scope: "department", scopeId: A.departmentId });
    expect((await vote(C, "post", dept.id)).body.error.code).toBe("NO_ACCESS");
    expect((await vote(B, "post", "abc")).status).toBe(400);
    expect((await vote(B, "post", randomUUID())).status).toBe(404);
    expect((await vote(B, "reply", randomUUID())).status).toBe(404);
    expect((await vote(admin, "post", dept.id)).body.error.code).toBe("FORBIDDEN");
    const reply = await newReply(B, dept.id);
    await db.post.update({ where: { id: dept.id }, data: { removedAt: new Date() } });
    expect((await vote(D, "post", dept.id)).status).toBe(404);
    expect((await vote(D, "reply", reply.id)).status).toBe(404);
  });

  test("concurrent votes from one student keep points equal to 2 × votes", async () => {
    const post = await newPost(A);
    const before = await points(A.id);
    const results = await Promise.all([vote(B, "post", post.id), vote(B, "post", post.id), vote(B, "post", post.id)]);
    for (const r of results) expect(r.status).toBe(200);
    const count = await db.vote.count({ where: { postId: post.id } });
    expect(count).toBeLessThanOrEqual(1);
    expect(await points(A.id)).toBe(before + 2 * count);
  });

  test("AC8 asker accepts, changes, re-accepts: the +10 moves exactly once", async () => {
    const post = await newPost(A, { isQuestion: true });
    const rB = await newReply(B, post.id);
    const rD = await newReply(D, post.id);
    const before = { b: await points(B.id), d: await points(D.id) };

    const first = await accept(A, post.id, rB.id);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ id: post.id, answered: true, acceptedReplyId: rB.id });
    expect(await points(B.id)).toBe(before.b + 10);

    await accept(A, post.id, rD.id);
    expect({ b: await points(B.id), d: await points(D.id) }).toEqual({ b: before.b, d: before.d + 10 });

    expect((await accept(A, post.id, rD.id)).status).toBe(200);
    expect({ b: await points(B.id), d: await points(D.id) }).toEqual({ b: before.b, d: before.d + 10 });

    const replies = (await call(B.session, `/api/posts/${post.id}`)).body.replies;
    expect(replies.map((r: Json) => [r.id, r.isAccepted])).toEqual([
      [rB.id, false],
      [rD.id, true],
    ]);
  });

  test("accept errors: non-asker 403, not a question 422, own reply 422, reply of another post 404, admin 403", async () => {
    const q = await newPost(A, { isQuestion: true });
    const reply = await newReply(B, q.id);
    expect((await accept(B, q.id, reply.id)).body.error.code).toBe("FORBIDDEN");

    const notQ = await newPost(A);
    const r2 = await newReply(B, notQ.id);
    expect((await accept(A, notQ.id, r2.id)).body.error.code).toBe("NOT_A_QUESTION");

    const own = await newReply(A, q.id);
    expect((await accept(A, q.id, own.id)).body.error.code).toBe("OWN_CONTENT");
    expect((await accept(A, q.id, r2.id)).status).toBe(404);
    expect((await accept(A, q.id, "abc")).status).toBe(400);
    const adminRes = await call(admin, `/api/posts/${q.id}/accepted-reply`, "PUT", { replyId: reply.id });
    expect(adminRes.body.error.code).toBe("FORBIDDEN");
  });

  test("AC8 points: accepted reply with 2 upvotes gives its author 14", async () => {
    const q = await newPost(A, { isQuestion: true });
    const reply = await newReply(B, q.id);
    const before = await points(B.id);
    await vote(A, "reply", reply.id);
    await vote(D, "reply", reply.id);
    await accept(A, q.id, reply.id);
    expect(await points(B.id)).toBe(before + 14);
    const author = (await call(A.session, `/api/posts/${q.id}`)).body.replies[0].author;
    expect(author.points).toBe(before + 14);
  });
});

const report = (s: Student | Session, targetType: string, targetId: string) =>
  call("session" in s ? s.session : s, "/api/reports", "POST", { targetType, targetId });

describe("reports", () => {
  test("BR-014 report another's post: 201, again 409 ALREADY_REPORTED, still visible with reportedByViewer", async () => {
    const post = await newPost(A, { tags: [`rep${RUN}`] });
    const first = await report(B, "post", post.id);
    expect(first.status).toBe(201);
    expect(first.body).toEqual({ reported: true });
    const again = await report(B, "post", post.id);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("ALREADY_REPORTED");
    const list = await call(B.session, batchWall(A, `tag=rep${RUN}`));
    expect(list.body.items[0]).toMatchObject({ id: post.id, reportedByViewer: true });
    expect((await call(A.session, batchWall(A, `tag=rep${RUN}`))).body.items[0].reportedByViewer).toBe(false);
    expect(await db.report.count({ where: { postId: post.id, status: "OPEN" } })).toBe(1);
  });

  test("report a reply: 201, and the post shows reportedByViewer on that reply", async () => {
    const post = await newPost(A);
    const reply = await newReply(D, post.id);
    expect((await report(B, "reply", reply.id)).status).toBe(201);
    const replies = (await call(B.session, `/api/posts/${post.id}`)).body.replies;
    expect(replies[0]).toMatchObject({ id: reply.id, reportedByViewer: true });
  });

  test("own content 422, admin 403, other department 403, unknown 404, malformed 400", async () => {
    const post = await newPost(A, { scope: "department", scopeId: A.departmentId });
    expect((await report(A, "post", post.id)).body.error.code).toBe("OWN_CONTENT");
    expect((await report(admin, "post", post.id)).body.error.code).toBe("FORBIDDEN");
    expect((await report(C, "post", post.id)).body.error.code).toBe("NO_ACCESS");
    expect((await report(B, "post", randomUUID())).status).toBe(404);
    expect((await report(B, "post", "abc")).status).toBe(400);
  });

  test("Q-13 after the admin dismisses a report, the same student cannot report again", async () => {
    const post = await newPost(A);
    expect((await report(B, "post", post.id)).status).toBe(201);
    await db.report.updateMany({ where: { postId: post.id }, data: { status: "DISMISSED" } });
    expect((await report(B, "post", post.id)).status).toBe(409);
  });
});

describe("races (review fixes)", () => {
  test("a reply vote racing the reply's delete leaves no orphaned points", async () => {
    for (let i = 0; i < 6; i++) {
      const post = await newPost(A);
      const reply = await newReply(B, post.id);
      const before = await points(B.id);
      const [v, d] = await Promise.all([vote(A, "reply", reply.id), call(B.session, `/api/replies/${reply.id}`, "DELETE")]);
      expect([200, 404]).toContain(v.status);
      expect(d.status).toBe(204);
      expect(await points(B.id)).toBe(before);
    }
  });

  test("a reply vote racing the post's delete leaves no orphaned points", async () => {
    for (let i = 0; i < 6; i++) {
      const post = await newPost(A);
      const reply = await newReply(B, post.id);
      const before = await points(B.id);
      const [v, d] = await Promise.all([vote(D, "reply", reply.id), call(A.session, `/api/posts/${post.id}`, "DELETE")]);
      expect([200, 404]).toContain(v.status);
      expect(d.status).toBe(204);
      expect(await points(B.id)).toBe(before);
    }
  });

  test("accept racing un-flagging the question never leaves an accepted reply on a non-question", async () => {
    for (let i = 0; i < 6; i++) {
      const post = await newPost(A, { isQuestion: true });
      const reply = await newReply(B, post.id);
      const [a, f] = await Promise.all([accept(A, post.id, reply.id), call(A.session, `/api/posts/${post.id}`, "PATCH", { isQuestion: false })]);
      expect([200, 422]).toContain(a.status);
      expect([200, 422]).toContain(f.status);
      const row = await db.post.findUniqueOrThrow({ where: { id: post.id }, select: { isQuestion: true, acceptedReplyId: true } });
      expect(row.isQuestion || row.acceptedReplyId === null).toBe(true);
    }
  });

  test("accept racing the reply's delete answers 200 or 404, never 500, and points stay consistent", async () => {
    for (let i = 0; i < 6; i++) {
      const post = await newPost(A, { isQuestion: true });
      const reply = await newReply(B, post.id);
      const before = await points(B.id);
      const [a, d] = await Promise.all([accept(A, post.id, reply.id), call(B.session, `/api/replies/${reply.id}`, "DELETE")]);
      expect([200, 404]).toContain(a.status);
      expect(d.status).toBe(204);
      expect(await points(B.id)).toBe(before);
    }
  });
});
