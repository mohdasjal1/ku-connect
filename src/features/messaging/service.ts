import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import { ApiError, ruleError } from "@/server/errors";
import { publicUserSelect, toPublicUser, type PublicUser } from "@/server/serializers";
import {
  decideRequest,
  decideResponse,
  decideSend,
  karachiDayStart,
  orderedPair,
  viewerStatus,
  type ConversationStatus,
  type PairState,
} from "./rules";

// Database side of messaging (T-08). Every write loads the pair's state, asks rules.ts, then writes in
// one transaction. Privacy: the other person is always serialized with toPublicUser (BR-003).

type Tx = Prisma.TransactionClient;

export type MessageView = { id: string; conversationId: string; senderId: string; body: string; sentAt: string };

export type ConversationView = {
  id: string;
  /** As this viewer may see it: a declined requester still sees REQUESTED (BR-006). */
  status: ConversationStatus;
  /** true when the viewer sent the request (S12 "My request pending" vs the incoming request banner). */
  iAmRequester: boolean;
  other: PublicUser;
  lastMessage: MessageView | null;
  /** Last activity: newest message, or the last status change. */
  updatedAt: string;
  /** When the request was accepted (S12 "Request accepted · Sunday"); null until then. */
  acceptedAt: string | null;
};

const conversationSelect = {
  id: true,
  userAId: true,
  userBId: true,
  requesterId: true,
  status: true,
  declinedAt: true,
  updatedAt: true,
  userA: { select: publicUserSelect },
  userB: { select: publicUserSelect },
  messages: { orderBy: { sentAt: "desc" }, take: 1 },
} as const;

type ConversationRow = Prisma.ConversationGetPayload<{ select: typeof conversationSelect }>;
type MessageRow = { id: string; conversationId: string; senderId: string; body: string; sentAt: Date };

export function toMessageView(m: MessageRow): MessageView {
  return { id: m.id, conversationId: m.conversationId, senderId: m.senderId, body: m.body, sentAt: m.sentAt.toISOString() };
}

function toConversationView(c: ConversationRow, meId: string): ConversationView {
  const last = c.messages[0] ?? null;
  const updated = last && last.sentAt > c.updatedAt ? last.sentAt : c.updatedAt;
  return {
    id: c.id,
    status: viewerStatus(c, meId),
    iAmRequester: c.requesterId === meId,
    other: toPublicUser(c.userAId === meId ? c.userB : c.userA),
    lastMessage: last ? toMessageView(last) : null,
    updatedAt: updated.toISOString(),
    // The row only changes on status changes, so for an accepted chat updatedAt is the acceptance time.
    acceptedAt: c.status === "ACCEPTED" ? c.updatedAt.toISOString() : null,
  };
}

/** A student another student may message: exists, role STUDENT, not banned, not deleted. */
async function isAvailable(db: Tx, userId: string): Promise<boolean> {
  const u = await db.user.findUnique({ where: { id: userId }, select: { role: true, banned: true, deletedAt: true } });
  return !!u && u.role === "STUDENT" && !u.banned && !u.deletedAt;
}

async function blocksBetween(db: Tx, meId: string, otherId: string) {
  const rows = await db.block.findMany({
    where: { OR: [{ blockerId: meId, blockedId: otherId }, { blockerId: otherId, blockedId: meId }] },
    select: { blockerId: true },
  });
  return { iBlocked: rows.some((r) => r.blockerId === meId), theyBlocked: rows.some((r) => r.blockerId === otherId) };
}

async function pairState(db: Tx, meId: string, otherId: string, conversation: PairState["conversation"]): Promise<PairState> {
  const [otherAvailable, blocks] = await Promise.all([isAvailable(db, otherId), blocksBetween(db, meId, otherId)]);
  return { meId, otherId, otherAvailable, ...blocks, conversation };
}

/** Serialize writes per pair and per sender (mutual requests, daily limit) with transaction-scoped locks. */
async function lock(db: Tx, ...keys: string[]) {
  for (const key of keys) await db.$queryRaw`select 1 as ok from pg_advisory_xact_lock(hashtext(${key}))`;
}

function participantOther(c: { userAId: string; userBId: string }, meId: string): string | null {
  if (c.userAId === meId) return c.userBId;
  if (c.userBId === meId) return c.userAId;
  return null;
}

async function loadView(db: Tx, conversationId: string, meId: string): Promise<ConversationView> {
  const row = await db.conversation.findUniqueOrThrow({ where: { id: conversationId }, select: conversationSelect });
  return toConversationView(row, meId);
}

/** POST /api/conversations. Returns the HTTP status (201 new request, 200 mutual accept) and the view. */
export async function sendRequest(meId: string, toUserId: string, body: string, now = new Date()) {
  return getDb().$transaction(async (db) => {
    const pair = orderedPair(meId, toUserId);
    await lock(db, `pair:${pair.userAId}:${pair.userBId}`, `requests:${meId}`);

    const existing = meId === toUserId ? null : await db.conversation.findUnique({ where: { userAId_userBId: pair } });
    const state = await pairState(db, meId, toUserId, existing);
    const requestsToday = await db.requestLog.count({ where: { userId: meId, createdAt: { gte: karachiDayStart(now) } } });
    const decision = decideRequest({ ...state, requestsToday, now });

    switch (decision.kind) {
      case "error":
        throw ruleError(decision);
      case "fake": {
        // BR-007: looks exactly like a new request; nothing is stored except the sender's own count.
        await db.requestLog.create({ data: { userId: meId } });
        const other = await db.user.findUniqueOrThrow({ where: { id: toUserId }, select: publicUserSelect });
        const id = randomUUID();
        const sentAt = now.toISOString();
        const view: ConversationView = {
          id,
          status: "REQUESTED",
          iAmRequester: true,
          other: toPublicUser(other),
          lastMessage: { id: randomUUID(), conversationId: id, senderId: meId, body, sentAt },
          updatedAt: sentAt,
          acceptedAt: null,
        };
        return { status: 201, conversation: view };
      }
      case "accept-mutual": {
        // BR-005: their pending request is accepted by mine; my message joins the chat.
        await db.conversation.update({ where: { id: existing!.id }, data: { status: "ACCEPTED" } });
        await db.message.create({ data: { conversationId: existing!.id, senderId: meId, body } });
        return { status: 200, conversation: await loadView(db, existing!.id, meId) };
      }
      case "reuse": {
        // Q-30: one row per pair. A declined row becomes a fresh request from me; the old request
        // message (a declined row never had more than one) is removed so the new request starts clean.
        await db.message.deleteMany({ where: { conversationId: existing!.id } });
        await db.conversation.update({
          where: { id: existing!.id },
          data: { requesterId: meId, status: "REQUESTED", declinedAt: null },
        });
        await db.message.create({ data: { conversationId: existing!.id, senderId: meId, body } });
        await db.requestLog.create({ data: { userId: meId } });
        return { status: 201, conversation: await loadView(db, existing!.id, meId) };
      }
      case "create": {
        const created = await db.conversation.create({
          data: { ...pair, requesterId: meId, status: "REQUESTED", messages: { create: { senderId: meId, body } } },
        });
        await db.requestLog.create({ data: { userId: meId } });
        return { status: 201, conversation: await loadView(db, created.id, meId) };
      }
    }
  });
}

/** POST /api/conversations/{id}/messages (accepted chats only, AC10/AC12). */
export async function sendMessage(meId: string, conversationId: string, body: string, now = new Date()) {
  return getDb().$transaction(async (db) => {
    const c = await db.conversation.findUnique({ where: { id: conversationId } });
    const otherId = c ? participantOther(c, meId) : null;
    if (!c || !otherId) throw new ApiError(404, "NOT_FOUND", "Conversation not found.");
    const decision = decideSend(await pairState(db, meId, otherId, c));
    if (decision.kind === "error") throw ruleError(decision);
    if (decision.kind === "fake") {
      // BR-007: "appears sent" to someone who blocked the sender. Not stored, not delivered.
      return toMessageView({ id: randomUUID(), conversationId, senderId: meId, body, sentAt: now });
    }
    // Realtime: this INSERT is what the other participant's open chat receives (RLS: participants only).
    return toMessageView(await db.message.create({ data: { conversationId, senderId: meId, body } }));
  });
}

/** POST …/accept and …/decline. Returns the view (accept) or null (decline). */
export async function answerRequest(meId: string, conversationId: string, answer: "accept" | "decline") {
  return getDb().$transaction(async (db) => {
    const c = await db.conversation.findUnique({ where: { id: conversationId } });
    const otherId = c ? participantOther(c, meId) : null;
    if (!c || !otherId) throw new ApiError(404, "NOT_FOUND", "Request not found.");
    await lock(db, `pair:${c.userAId}:${c.userBId}`);
    const fresh = await db.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    const decision = decideResponse(await pairState(db, meId, otherId, fresh), answer);
    if (decision.kind === "error") throw ruleError(decision);
    if (decision.kind === "accept") await db.conversation.update({ where: { id: c.id }, data: { status: "ACCEPTED" } });
    if (decision.kind === "decline") {
      await db.conversation.update({ where: { id: c.id }, data: { status: "DECLINED", declinedAt: new Date() } });
    }
    return answer === "accept" ? loadView(db, c.id, meId) : null;
  });
}

/** Conversations hidden from both people because one blocked the other (BR-007, AC14, S11 edge case). */
function notBlocked(meId: string): Prisma.ConversationWhereInput {
  // The participant who is not me either blocked me or was blocked by me. (I can never block myself,
  // so testing both participants is the same as testing "the other one".)
  const inBlockWithMe = { OR: [{ blocksMade: { some: { blockedId: meId } } }, { blocksReceived: { some: { blockerId: meId } } }] };
  return { NOT: { OR: [{ userA: inBlockWithMe }, { userB: inBlockWithMe }] } };
}

const mine = (meId: string): Prisma.ConversationWhereInput => ({ OR: [{ userAId: meId }, { userBId: meId }] });

/** Incoming pending requests from people who can still be answered (badge, Requests tab). */
function incomingWhere(meId: string): Prisma.ConversationWhereInput {
  const activeRequester = { requester: { role: "STUDENT" as const, banned: false, deletedAt: null } };
  return { AND: [mine(meId), notBlocked(meId), { status: "REQUESTED", requesterId: { not: meId }, ...activeRequester }] };
}

export async function pendingRequestCount(meId: string): Promise<number> {
  return getDb().conversation.count({ where: incomingWhere(meId) });
}

/**
 * GET /api/conversations?tab=. Chats = accepted chats + my own requests still waiting (S12 "My request
 * pending"; a declined one keeps looking pending, BR-006). Requests = incoming pending requests.
 * Sorted by last activity, newest first. A student has few conversations, so this sorts in memory and
 * the cursor is an offset.
 */
export async function inbox(meId: string, tab: "chats" | "requests", cursor: string | undefined, limit: number) {
  const where: Prisma.ConversationWhereInput =
    tab === "requests"
      ? incomingWhere(meId)
      : {
          AND: [
            mine(meId),
            notBlocked(meId),
            { OR: [{ status: "ACCEPTED" }, { requesterId: meId, status: { in: ["REQUESTED", "DECLINED"] } }] },
          ],
        };
  const [rows, requestCount] = await Promise.all([
    getDb().conversation.findMany({ where, select: conversationSelect }),
    pendingRequestCount(meId),
  ]);
  const views = rows.map((r) => toConversationView(r, meId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const offset = cursor && /^\d+$/.test(cursor) ? Number(cursor) : 0;
  const items = views.slice(offset, offset + limit);
  const nextCursor = offset + limit < views.length ? String(offset + limit) : null;
  return { items, nextCursor, requestCount };
}

/** GET /api/conversations/{id}: the conversation and a page of messages, oldest first. */
export async function conversationWithMessages(meId: string, conversationId: string, before: Date | undefined, limit: number) {
  const db = getDb();
  const row = await db.conversation.findUnique({ where: { id: conversationId }, select: conversationSelect });
  const otherId = row ? participantOther(row, meId) : null;
  if (!row || !otherId) throw new ApiError(404, "NOT_FOUND", "Conversation not found.");

  const [blocks, otherAvailable, page] = await Promise.all([
    blocksBetween(db, meId, otherId),
    isAvailable(db, otherId),
    db.message.findMany({
      where: { conversationId, ...(before ? { sentAt: { lt: before } } : {}) },
      orderBy: { sentAt: "desc" },
      take: limit + 1,
    }),
  ]);
  const hasMore = page.length > limit;
  const messages = page.slice(0, limit).reverse().map(toMessageView);
  return {
    conversation: {
      ...toConversationView(row, meId),
      // S12 "Blocked" state for the blocker only; the blocked person is never told (BR-007).
      blockedByMe: blocks.iBlocked,
      // Banned or deleted other person: chat stays readable, composer disabled (BR-023, Q-14).
      closed: !otherAvailable,
    },
    messages,
    nextBefore: hasMore && messages.length ? messages[0].sentAt : null,
  };
}

/** POST /api/blocks. Blocking is silent and idempotent. Only students can be blocked. */
export async function block(meId: string, userId: string) {
  if (userId === meId) throw new ApiError(400, "VALIDATION", "You can't block yourself.");
  const db = getDb();
  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target || target.role !== "STUDENT") throw new ApiError(404, "NOT_FOUND", "This student isn't available.");
  await db.block.createMany({ data: [{ blockerId: meId, blockedId: userId }], skipDuplicates: true });
}

export async function unblock(meId: string, userId: string) {
  await getDb().block.deleteMany({ where: { blockerId: meId, blockedId: userId } });
}

/** GET /api/blocks: people I blocked, newest first, as PublicUser (S17 settings). */
export async function blockedUsers(meId: string): Promise<PublicUser[]> {
  const rows = await getDb().block.findMany({
    where: { blockerId: meId },
    orderBy: { createdAt: "desc" },
    select: { blocked: { select: publicUserSelect } },
  });
  return rows.map((r) => toPublicUser(r.blocked));
}
