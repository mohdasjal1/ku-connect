import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { anonClient, adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-08 acceptance tests over HTTP against the running app (see vitest.api.config.mts).
// Creates its own students ("t08-…"), and removes them and everything they made afterwards.

const db = adminPrisma();
const service = serviceClient();
const PASSWORD = "t08-password-123";
const ids: string[] = [];

type Student = { id: string; email: string; name: string; s: Session };

async function student(name: string): Promise<Student> {
  const batch = await db.batch.findFirstOrThrow({ select: { id: true, program: { select: { departmentId: true } } } });
  const email = `t08-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    app_metadata: { role: "STUDENT" },
  });
  if (error) throw error;
  ids.push(data.user.id);
  await db.user.create({
    data: { id: data.user.id, name, email, role: "STUDENT", batchId: batch.id, departmentId: batch.program.departmentId },
  });
  const s = new Session();
  const login = await s.json("/api/auth/login", { email, password: PASSWORD });
  expect(login.status).toBe(200);
  return { id: data.user.id, email, name, s };
}

const request = (from: Student, to: Student, body = "Hi, which area are you from?") =>
  from.s.json("/api/conversations", { toUserId: to.id, body });
const send = (from: Student, conversationId: string, body = "Hello") =>
  from.s.json(`/api/conversations/${conversationId}/messages`, { body, clientId: "c-1" });
const inbox = async (who: Student, tab: "chats" | "requests") =>
  (await (await who.s.fetch(`/api/conversations?tab=${tab}`)).json()) as {
    items: { id: string; status: string; iAmRequester: boolean; other: Record<string, unknown> }[];
    requestCount: number;
  };

beforeAll(async () => {
  await assertServerUp();
});

afterAll(async () => {
  if (ids.length) {
    await db.conversation.deleteMany({ where: { OR: [{ userAId: { in: ids } }, { userBId: { in: ids } }] } }); // messages cascade
    await db.block.deleteMany({ where: { OR: [{ blockerId: { in: ids } }, { blockedId: { in: ids } }] } });
    await db.requestLog.deleteMany({ where: { userId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
});

describe("requests and acceptance", () => {
  let a: Student, b: Student, c: Student, conversationId: string;
  beforeAll(async () => {
    [a, b, c] = await Promise.all([student("Asad Test"), student("Bushra Test"), student("Chand Test")]);
  });

  test("AC10: a first message creates a request; no second message until accepted", async () => {
    const res = await request(a, b);
    expect(res.status).toBe(201);
    const { conversation } = await res.json();
    conversationId = conversation.id;
    expect(conversation).toMatchObject({ status: "REQUESTED", iAmRequester: true, acceptedAt: null });
    expect(conversation.lastMessage.body).toBe("Hi, which area are you from?");

    const second = await send(a, conversationId);
    expect(second.status).toBe(422);
    expect((await second.json()).error.code).toBe("NOT_ACCEPTED");
    expect((await request(a, b)).status).toBe(409); // ALREADY_PENDING
    expect((await send(b, conversationId)).status).toBe(422); // receiver can't chat before accepting either
  });

  test("AC11: the receiver sees the request with name, department and batch only, and a badge count", async () => {
    const box = await inbox(b, "requests");
    expect(box.requestCount).toBe(1);
    expect(box.items).toHaveLength(1);
    expect(Object.keys(box.items[0].other).sort()).toEqual(["batch", "department", "id", "name"]);
    expect(box.items[0].other.name).toBe("Asad Test");
    expect(JSON.stringify(box)).not.toContain(a.email);
    expect(await (await b.s.fetch("/api/conversations/unread-count")).json()).toEqual({ pendingRequests: 1 });
    // The sender's own waiting request shows in their Chats tab (S12 "My request pending").
    expect((await inbox(a, "chats")).items.map((i) => i.id)).toContain(conversationId);
  });

  test("only the receiver can accept; outsiders get 404", async () => {
    expect((await a.s.fetch(`/api/conversations/${conversationId}/accept`, { method: "POST" })).status).toBe(403);
    expect((await c.s.fetch(`/api/conversations/${conversationId}/accept`, { method: "POST" })).status).toBe(404);
    expect((await c.s.fetch(`/api/conversations/${conversationId}`)).status).toBe(404);
  });

  test("accept opens the chat for both; messages come back oldest first", async () => {
    const res = await b.s.fetch(`/api/conversations/${conversationId}/accept`, { method: "POST" });
    expect(res.status).toBe(200);
    expect((await res.json()).conversation).toMatchObject({ status: "ACCEPTED", iAmRequester: false });

    const sent = await send(b, conversationId, "Gulshan Block 13! You?");
    expect(sent.status).toBe(201);
    expect(await sent.json()).toMatchObject({ body: "Gulshan Block 13! You?", senderId: b.id, clientId: "c-1" });
    expect((await send(a, conversationId, "Block 13 too")).status).toBe(201);

    const view = await (await a.s.fetch(`/api/conversations/${conversationId}`)).json();
    expect(view.conversation).toMatchObject({ status: "ACCEPTED", blockedByMe: false, closed: false });
    expect(view.conversation.acceptedAt).not.toBeNull();
    expect(view.messages.map((m: { body: string }) => m.body)).toEqual([
      "Hi, which area are you from?",
      "Gulshan Block 13! You?",
      "Block 13 too",
    ]);
    expect((await inbox(b, "requests")).requestCount).toBe(0);
  });

  test("message paging: ?before returns older messages", async () => {
    const page = await (await a.s.fetch(`/api/conversations/${conversationId}?limit=2`)).json();
    expect(page.messages).toHaveLength(2);
    expect(page.nextBefore).toBe(page.messages[0].sentAt);
    const older = await (await a.s.fetch(`/api/conversations/${conversationId}?limit=2&before=${encodeURIComponent(page.nextBefore)}`)).json();
    expect(older.messages.map((m: { body: string }) => m.body)).toEqual(["Hi, which area are you from?"]);
    expect(older.nextBefore).toBeNull();
  });

  test("AC12 precondition: Realtime delivers a new message to the other participant only", async () => {
    const reader = anonClient();
    await reader.auth.signInWithPassword({ email: b.email, password: PASSWORD });
    const outsider = anonClient();
    await outsider.auth.signInWithPassword({ email: c.email, password: PASSWORD });

    // RLS: participant reads the rows, outsider reads none.
    expect((await reader.from("messages").select("id").eq("conversation_id", conversationId)).data?.length).toBe(3);
    expect((await outsider.from("messages").select("id").eq("conversation_id", conversationId)).data).toEqual([]);

    let sentAt = 0;
    const received = new Promise<{ body: string; at: number }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("no Realtime event within 10 s")), 10_000);
      reader
        .channel(`t08-${conversationId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (p) => {
          clearTimeout(timer);
          resolve({ body: (p.new as { body: string }).body, at: Date.now() });
        })
        .subscribe(async (status) => {
          if (status !== "SUBSCRIBED") return;
          // Supabase starts streaming changes a moment after SUBSCRIBED; 0.5 s was too short (T-08 notes).
          await new Promise((r) => setTimeout(r, 2500));
          sentAt = Date.now();
          expect((await send(a, conversationId, "Deal. Chowrangi stop at 7:15?")).status).toBe(201);
        });
    });
    const event = await received;
    expect(event.body).toBe("Deal. Chowrangi stop at 7:15?");
    expect(event.at - sentAt).toBeLessThan(3000); // AC12: within 3 seconds
    await reader.removeAllChannels();
    await reader.auth.signOut();
    await outsider.auth.signOut();
  });
});

describe("BR-005 mutual requests", () => {
  test("a request to someone whose request is pending accepts it and opens the chat", async () => {
    const [x, y] = await Promise.all([student("Xenia Test"), student("Yasir Test")]);
    const first = await (await request(x, y, "Hi Yasir")).json();
    const res = await request(y, x, "Hi Xenia");
    expect(res.status).toBe(200);
    const { conversation } = await res.json();
    expect(conversation).toMatchObject({ id: first.conversation.id, status: "ACCEPTED" });
    const view = await (await x.s.fetch(`/api/conversations/${conversation.id}`)).json();
    expect(view.messages.map((m: { body: string }) => m.body)).toEqual(["Hi Yasir", "Hi Xenia"]);
  });
});

describe("AC13 / BR-006 decline and cooldown", () => {
  test("decline is silent; the sender can't request again for 7 days, then can", async () => {
    const [e, f] = await Promise.all([student("Erum Test"), student("Faraz Test")]);
    const { conversation } = await (await request(e, f, "First try")).json();
    expect((await f.s.fetch(`/api/conversations/${conversation.id}/decline`, { method: "POST" })).status).toBe(204);

    // Silent: the sender still sees a waiting request; the receiver's Requests tab is empty.
    const chats = await inbox(e, "chats");
    expect(chats.items.find((i) => i.id === conversation.id)?.status).toBe("REQUESTED");
    const view = await (await e.s.fetch(`/api/conversations/${conversation.id}`)).json();
    expect(view.conversation.status).toBe("REQUESTED");
    expect((await inbox(f, "requests")).items).toHaveLength(0);

    const again = await request(e, f, "Second try");
    expect(again.status).toBe(422);
    expect((await again.json()).error).toMatchObject({ code: "COOLDOWN", message: "You can't message this person right now." });

    // 7 days later (moved back in the database): the same row becomes a fresh request (Q-30).
    await db.conversation.update({ where: { id: conversation.id }, data: { declinedAt: new Date(Date.now() - 7 * 864e5 - 60_000) } });
    const later = await request(e, f, "Third try");
    expect(later.status).toBe(201);
    expect((await later.json()).conversation).toMatchObject({ id: conversation.id, status: "REQUESTED" });
    const box = await inbox(f, "requests");
    expect(box.items.map((i) => i.id)).toEqual([conversation.id]);
    const fresh = await (await f.s.fetch(`/api/conversations/${conversation.id}`)).json();
    expect(fresh.messages.map((m: { body: string }) => m.body)).toEqual(["Third try"]);
  });

  test("the person who declined may still request the other any time", async () => {
    const [g, h] = await Promise.all([student("Ghazal Test"), student("Hamza Test")]);
    const { conversation } = await (await request(g, h)).json();
    await h.s.fetch(`/api/conversations/${conversation.id}/decline`, { method: "POST" });
    const res = await request(h, g, "Changed my mind");
    expect(res.status).toBe(201);
    expect((await inbox(g, "requests")).items.map((i) => i.id)).toEqual([conversation.id]);
  });
});

describe("AC14 / BR-007 blocks", () => {
  let p: Student, q: Student, conversationId: string;
  beforeAll(async () => {
    [p, q] = await Promise.all([student("Parveen Test"), student("Qasim Test")]);
    conversationId = (await (await request(q, p)).json()).conversation.id;
    await p.s.fetch(`/api/conversations/${conversationId}/accept`, { method: "POST" });
  });

  test("block is 201, idempotent, and listed for the blocker as a PublicUser", async () => {
    expect((await p.s.json("/api/blocks", { userId: q.id })).status).toBe(201);
    expect((await p.s.json("/api/blocks", { userId: q.id })).status).toBe(201);
    const list = await (await p.s.fetch("/api/blocks")).json();
    expect(list.items).toHaveLength(1);
    expect(Object.keys(list.items[0]).sort()).toEqual(["batch", "department", "id", "name"]);
  });

  test("the chat disappears from both inboxes", async () => {
    expect((await inbox(p, "chats")).items.map((i) => i.id)).not.toContain(conversationId);
    expect((await inbox(q, "chats")).items.map((i) => i.id)).not.toContain(conversationId);
  });

  test("messaging the blocker appears sent but is not stored; the blocker can't send", async () => {
    const before = await db.message.count({ where: { conversationId } });
    const res = await send(q, conversationId, "Are you there?");
    expect(res.status).toBe(201);
    expect((await res.json()).body).toBe("Are you there?");
    expect(await db.message.count({ where: { conversationId } })).toBe(before);

    const mine = await send(p, conversationId);
    expect(mine.status).toBe(403);
    expect((await mine.json()).error.code).toBe("BLOCKED");
    const view = await (await p.s.fetch(`/api/conversations/${conversationId}`)).json();
    expect(view.conversation.blockedByMe).toBe(true);
    const theirView = await (await q.s.fetch(`/api/conversations/${conversationId}`)).json();
    expect(theirView.conversation.blockedByMe).toBe(false); // never told
  });

  test("a new request to the blocker looks like success and creates nothing", async () => {
    const r = await student("Rida Test");
    expect((await r.s.json("/api/blocks", { userId: q.id })).status).toBe(201);
    const res = await request(q, r, "Hello?");
    expect(res.status).toBe(201);
    expect((await res.json()).conversation.status).toBe("REQUESTED");
    expect(await db.conversation.count({ where: { OR: [{ userAId: r.id }, { userBId: r.id }] } })).toBe(0);
    expect((await inbox(r, "requests")).items).toHaveLength(0);
    // The blocker can't request the person they blocked (they're hidden from them).
    expect((await request(r, q)).status).toBe(404);
  });

  test("unblock brings the chat back", async () => {
    expect((await p.s.fetch(`/api/blocks/${q.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await inbox(p, "chats")).items.map((i) => i.id)).toContain(conversationId);
    expect((await send(p, conversationId, "Sorry, unblocked")).status).toBe(201);
  });
});

describe("AC15 / BR-008 daily limit", () => {
  test("the 21st request in a Karachi day is refused", async () => {
    const [s, t] = await Promise.all([student("Sana Test"), student("Taha Test")]);
    await db.requestLog.createMany({ data: Array.from({ length: 20 }, () => ({ userId: s.id })) });
    const res = await request(s, t);
    expect(res.status).toBe(422);
    expect((await res.json()).error).toMatchObject({ code: "DAILY_LIMIT", message: "Daily request limit reached" });
    // Yesterday's (Karachi) requests don't count.
    await db.requestLog.updateMany({ where: { userId: s.id }, data: { createdAt: new Date(Date.now() - 864e5 - 60_000) } });
    expect((await request(s, t)).status).toBe(201);
  });
});

describe("validation and access", () => {
  let u: Student;
  beforeAll(async () => {
    u = await student("Uzma Test");
  });

  test("signed out → 401 on every route", async () => {
    const anon = new Session();
    for (const path of ["/api/conversations", "/api/conversations/unread-count", "/api/blocks"]) {
      expect((await anon.fetch(path)).status).toBe(401);
    }
    expect((await anon.json("/api/conversations", { toUserId: u.id, body: "x" })).status).toBe(401);
  });

  test("bad input → 400 with field messages; unknown people and ids → 404", async () => {
    const empty = await u.s.json("/api/conversations", { toUserId: u.id, body: "   " });
    expect(empty.status).toBe(400);
    expect((await empty.json()).error.fields.body).toBe("Write a message.");
    const long = await u.s.json("/api/conversations", { toUserId: u.id, body: "x".repeat(1001) });
    expect((await long.json()).error.fields.body).toBe("Keep it under 1,000 characters.");
    expect((await u.s.json("/api/conversations", { toUserId: u.id, body: "me" })).status).toBe(400); // self
    expect((await u.s.json("/api/conversations", { toUserId: randomUUID(), body: "hi" })).status).toBe(404);
    expect((await u.s.fetch("/api/conversations/not-a-uuid")).status).toBe(404);
    expect((await u.s.fetch(`/api/conversations/${randomUUID()}`)).status).toBe(404);
    expect((await u.s.json("/api/blocks", { userId: u.id })).status).toBe(400);
    expect((await u.s.fetch("/api/conversations?tab=nope")).status).toBe(400);
  });
});
