// Messaging rules (BR-004…BR-008, BR-023), pure so they are unit-tested without a database.
// The API routes load a PairState, ask these functions what to do, then do it in one transaction.

export const DAILY_REQUEST_LIMIT = 20; // BR-008
export const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // BR-006
const KARACHI_OFFSET_MS = 5 * 60 * 60 * 1000; // Asia/Karachi is UTC+5 all year (no DST)
const DAY_MS = 24 * 60 * 60 * 1000;

export type ConversationStatus = "REQUESTED" | "ACCEPTED" | "DECLINED";

/** What the rules need to know about one pair of students, from the viewer's ("me") side. */
export type PairState = {
  meId: string;
  otherId: string;
  /** false if the other user is missing, banned, deleted or not a student. */
  otherAvailable: boolean;
  iBlocked: boolean;
  theyBlocked: boolean;
  conversation: { id: string; requesterId: string; status: ConversationStatus; declinedAt: Date | null } | null;
};

export type RuleCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "CONFLICT"
  | "DAILY_LIMIT"
  | "COOLDOWN"
  | "ALREADY_PENDING"
  | "ALREADY_CHAT"
  | "NOT_ACCEPTED"
  | "BLOCKED"
  | "CLOSED";

export type RuleError = { kind: "error"; status: number; code: RuleCode; message: string };

const err = (status: number, code: RuleCode, message: string): RuleError => ({ kind: "error", status, code, message });

export type ResponseDecision = { kind: "accept" } | { kind: "decline" } | { kind: "noop" } | RuleError;

/**
 * POST …/accept and …/decline by `me`. Only the receiver of a pending request may answer it.
 * Repeating the same answer is harmless (noop); a block either way hides the request (404).
 */
export function decideResponse(s: PairState, answer: "accept" | "decline"): ResponseDecision {
  const c = s.conversation;
  if (!c || s.iBlocked || s.theyBlocked) return err(404, "NOT_FOUND", "Request not found.");
  if (c.requesterId === s.meId) return err(403, "FORBIDDEN", "Only the person who received this request can answer it.");
  if (answer === "accept" && c.status === "ACCEPTED") return { kind: "noop" };
  if (answer === "decline" && c.status === "DECLINED") return { kind: "noop" };
  if (c.status !== "REQUESTED") return err(409, "CONFLICT", "This request is no longer pending.");
  if (!s.otherAvailable) return err(422, "CLOSED", MESSAGES.closed);
  return { kind: answer };
}

// Copy from spec §12 and the approved screens. "can't message" deliberately says nothing about why (BR-006).
export const MESSAGES = {
  self: "You can't message yourself.",
  notFound: "This student isn't available.",
  alreadyPending: "Your request is waiting for them to accept.",
  alreadyChat: "You already have a chat with this student.",
  cooldown: "You can't message this person right now.",
  dailyLimit: "Daily request limit reached",
  notAccepted: "You can send more messages after they accept your request.",
  blocked: "You blocked this student. Unblock them to send messages.",
  closed: "This conversation is closed.",
} as const;

/** Start of the Asia/Karachi calendar day containing `now`, as a UTC instant (BR-008 "per day"). */
export function karachiDayStart(now: Date): Date {
  const local = now.getTime() + KARACHI_OFFSET_MS;
  return new Date(local - (((local % DAY_MS) + DAY_MS) % DAY_MS) - KARACHI_OFFSET_MS);
}

/** Conversations store each pair once, ordered (CHECK user_a_id < user_b_id). */
export function orderedPair(x: string, y: string): { userAId: string; userBId: string } {
  return x < y ? { userAId: x, userBId: y } : { userAId: y, userBId: x };
}

function inCooldown(c: NonNullable<PairState["conversation"]>, meId: string, now: Date): boolean {
  return c.status === "DECLINED" && c.requesterId === meId && c.declinedAt !== null && now.getTime() - c.declinedAt.getTime() < COOLDOWN_MS;
}

export type RequestDecision =
  | { kind: "create" } // new conversation row + first message
  | { kind: "reuse" } // DECLINED row becomes a new request from me (Q-30)
  | { kind: "accept-mutual" } // their request to me was pending: accept it and add my message (BR-005)
  | { kind: "fake" } // they blocked me: answer like a success, store nothing (BR-007)
  | RuleError;

/** POST /api/conversations: may `me` send a request (first message) to `other`? */
export function decideRequest(s: PairState & { requestsToday: number; now: Date }): RequestDecision {
  if (s.meId === s.otherId) return err(400, "VALIDATION", MESSAGES.self);
  if (!s.otherAvailable || s.iBlocked) return err(404, "NOT_FOUND", MESSAGES.notFound);

  const c = s.conversation;
  if (c?.status === "ACCEPTED") return err(409, "ALREADY_CHAT", MESSAGES.alreadyChat);
  if (c?.status === "REQUESTED" && c.requesterId === s.meId) return err(409, "ALREADY_PENDING", MESSAGES.alreadyPending);
  if (s.theyBlocked) return { kind: "fake" };
  if (c?.status === "REQUESTED") return { kind: "accept-mutual" };
  if (c && inCooldown(c, s.meId, s.now)) return err(422, "COOLDOWN", MESSAGES.cooldown);
  if (s.requestsToday >= DAILY_REQUEST_LIMIT) return err(422, "DAILY_LIMIT", MESSAGES.dailyLimit);
  return c ? { kind: "reuse" } : { kind: "create" };
}

export type SendDecision = { kind: "send" } | { kind: "fake" } | RuleError;

/** POST /api/conversations/{id}/messages: may `me` add a message? `conversation` null = not a participant. */
export function decideSend(s: PairState): SendDecision {
  const c = s.conversation;
  if (!c) return err(404, "NOT_FOUND", "Conversation not found.");
  if (c.status !== "ACCEPTED") return err(422, "NOT_ACCEPTED", MESSAGES.notAccepted);
  if (!s.otherAvailable) return err(422, "CLOSED", MESSAGES.closed);
  if (s.iBlocked) return err(403, "BLOCKED", MESSAGES.blocked);
  if (s.theyBlocked) return { kind: "fake" };
  return { kind: "send" };
}

/** The status a participant is shown. The declined requester keeps seeing "REQUESTED" (BR-006: not told). */
export function viewerStatus(c: { requesterId: string; status: ConversationStatus }, meId: string): ConversationStatus {
  return c.status === "DECLINED" && c.requesterId === meId ? "REQUESTED" : c.status;
}

export type Relation = "self" | "none" | "request_sent" | "request_received" | "chat" | "cooldown";

/** `relation` next to a PublicUser in people lists (API_CONTRACTS §3). Blocked users are filtered out before this. */
export function relationFor(s: PairState & { now: Date }): Relation {
  if (s.meId === s.otherId) return "self";
  const c = s.conversation;
  if (!c || s.theyBlocked) return "none";
  if (c.status === "ACCEPTED") return "chat";
  if (c.status === "REQUESTED") return c.requesterId === s.meId ? "request_sent" : "request_received";
  return inCooldown(c, s.meId, s.now) ? "cooldown" : "none";
}
