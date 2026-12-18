import { describe, expect, test } from "vitest";
import {
  COOLDOWN_MS,
  DAILY_REQUEST_LIMIT,
  decideRequest,
  decideResponse,
  decideSend,
  karachiDayStart,
  orderedPair,
  relationFor,
  viewerStatus,
  type PairState,
} from "./rules";

const ME = "11111111-1111-4111-8111-111111111111";
const THEM = "22222222-2222-4222-8222-222222222222";
const NOW = new Date("2026-12-19T10:00:00.000Z");

const base: PairState = {
  meId: ME,
  otherId: THEM,
  otherAvailable: true,
  iBlocked: false,
  theyBlocked: false,
  conversation: null,
};
const conv = (c: Partial<NonNullable<PairState["conversation"]>>) => ({
  id: "c1",
  requesterId: ME,
  status: "REQUESTED" as const,
  declinedAt: null,
  ...c,
});

describe("karachiDayStart (BR-008 day = Asia/Karachi calendar day, UTC+5, no DST)", () => {
  test("10:00 UTC is 15:00 in Karachi → day starts 19:00 UTC the day before", () => {
    expect(karachiDayStart(NOW).toISOString()).toBe("2026-12-18T19:00:00.000Z");
  });
  test("18:59 UTC is still the same Karachi day; 19:00 UTC is the next", () => {
    expect(karachiDayStart(new Date("2026-12-19T18:59:59.999Z")).toISOString()).toBe("2026-12-18T19:00:00.000Z");
    expect(karachiDayStart(new Date("2026-12-19T19:00:00.000Z")).toISOString()).toBe("2026-12-19T19:00:00.000Z");
  });
});

describe("orderedPair (DB CHECK user_a_id < user_b_id)", () => {
  test("same pair in either order", () => {
    expect(orderedPair(THEM, ME)).toEqual({ userAId: ME, userBId: THEM });
    expect(orderedPair(ME, THEM)).toEqual({ userAId: ME, userBId: THEM });
  });
});

describe("decideRequest", () => {
  const ok = { ...base, requestsToday: 0, now: NOW };

  test("no conversation → new request (AC10)", () => {
    expect(decideRequest(ok)).toEqual({ kind: "create" });
  });
  test("to yourself → 400", () => {
    expect(decideRequest({ ...ok, otherId: ME })).toMatchObject({ kind: "error", status: 400 });
  });
  test("receiver missing, banned, deleted or admin → 404", () => {
    expect(decideRequest({ ...ok, otherAvailable: false })).toMatchObject({ kind: "error", status: 404 });
  });
  test("I blocked them → 404 (they are hidden from me)", () => {
    expect(decideRequest({ ...ok, iBlocked: true })).toMatchObject({ kind: "error", status: 404 });
  });
  test("they blocked me → silent fake success, nothing stored (BR-007)", () => {
    expect(decideRequest({ ...ok, theyBlocked: true })).toEqual({ kind: "fake" });
  });
  test("they blocked me wins over the daily limit (looks exactly like success)", () => {
    expect(decideRequest({ ...ok, theyBlocked: true, requestsToday: DAILY_REQUEST_LIMIT })).toEqual({ kind: "fake" });
  });
  test("my request already pending → 409 ALREADY_PENDING", () => {
    expect(decideRequest({ ...ok, conversation: conv({}) })).toMatchObject({ status: 409, code: "ALREADY_PENDING" });
  });
  test("already a chat → 409 ALREADY_CHAT", () => {
    expect(decideRequest({ ...ok, conversation: conv({ status: "ACCEPTED" }) })).toMatchObject({
      status: 409,
      code: "ALREADY_CHAT",
    });
  });
  test("their request to me is pending → mutual accept (BR-005), not counted, no limit check", () => {
    const c = conv({ requesterId: THEM });
    expect(decideRequest({ ...ok, conversation: c, requestsToday: DAILY_REQUEST_LIMIT })).toEqual({ kind: "accept-mutual" });
  });
  test("they declined me less than 7 days ago → 422 COOLDOWN (AC13)", () => {
    const declinedAt = new Date(NOW.getTime() - COOLDOWN_MS + 1000);
    expect(decideRequest({ ...ok, conversation: conv({ status: "DECLINED", declinedAt }) })).toMatchObject({
      status: 422,
      code: "COOLDOWN",
    });
  });
  test("they declined me 7 days ago or more → reuse the row as a new request (Q-30)", () => {
    const declinedAt = new Date(NOW.getTime() - COOLDOWN_MS);
    expect(decideRequest({ ...ok, conversation: conv({ status: "DECLINED", declinedAt }) })).toEqual({ kind: "reuse" });
  });
  test("I declined them earlier → I may request them any time (cooldown binds only the declined sender)", () => {
    const c = conv({ requesterId: THEM, status: "DECLINED", declinedAt: NOW });
    expect(decideRequest({ ...ok, conversation: c })).toEqual({ kind: "reuse" });
  });
  test("20 requests today → the 21st is refused with 422 DAILY_LIMIT (AC15)", () => {
    expect(decideRequest({ ...ok, requestsToday: 19 })).toEqual({ kind: "create" });
    expect(decideRequest({ ...ok, requestsToday: DAILY_REQUEST_LIMIT })).toMatchObject({ status: 422, code: "DAILY_LIMIT" });
  });
  test("the daily limit also applies to a reused row", () => {
    const declinedAt = new Date(NOW.getTime() - COOLDOWN_MS * 2);
    const c = conv({ status: "DECLINED", declinedAt });
    expect(decideRequest({ ...ok, conversation: c, requestsToday: 20 })).toMatchObject({ code: "DAILY_LIMIT" });
  });
});

describe("decideSend (messages inside a conversation)", () => {
  const accepted = { ...base, conversation: conv({ status: "ACCEPTED" }) };

  test("accepted chat → send (AC12)", () => {
    expect(decideSend(accepted)).toEqual({ kind: "send" });
  });
  test("no conversation or not a participant → 404", () => {
    expect(decideSend({ ...base, conversation: null })).toMatchObject({ status: 404 });
  });
  test("request still pending → 422 NOT_ACCEPTED, for both sides (AC10, BR-004)", () => {
    expect(decideSend({ ...base, conversation: conv({}) })).toMatchObject({ status: 422, code: "NOT_ACCEPTED" });
    expect(decideSend({ ...base, conversation: conv({ requesterId: THEM }) })).toMatchObject({ code: "NOT_ACCEPTED" });
  });
  test("declined: the declined sender still sees it as pending → NOT_ACCEPTED (never told, BR-006)", () => {
    expect(decideSend({ ...base, conversation: conv({ status: "DECLINED", declinedAt: NOW }) })).toMatchObject({
      code: "NOT_ACCEPTED",
    });
  });
  test("they blocked me → silent fake success (BR-007)", () => {
    expect(decideSend({ ...accepted, theyBlocked: true })).toEqual({ kind: "fake" });
  });
  test("I blocked them → 403 BLOCKED", () => {
    expect(decideSend({ ...accepted, iBlocked: true })).toMatchObject({ status: 403, code: "BLOCKED" });
  });
  test("other person banned or deleted → 422 CLOSED (BR-023, Q-14)", () => {
    expect(decideSend({ ...accepted, otherAvailable: false })).toMatchObject({ status: 422, code: "CLOSED" });
  });
});

describe("decideResponse (accept / decline by the receiver, FR-012, FR-014)", () => {
  const incoming = { ...base, conversation: conv({ requesterId: THEM }) };

  test("receiver of a pending request may accept or decline", () => {
    expect(decideResponse(incoming, "accept")).toEqual({ kind: "accept" });
    expect(decideResponse(incoming, "decline")).toEqual({ kind: "decline" });
  });
  test("the requester cannot answer their own request → 403", () => {
    expect(decideResponse({ ...base, conversation: conv({}) }, "accept")).toMatchObject({ status: 403 });
  });
  test("not a participant, or a block either way → 404", () => {
    expect(decideResponse({ ...base, conversation: null }, "accept")).toMatchObject({ status: 404 });
    expect(decideResponse({ ...incoming, iBlocked: true }, "accept")).toMatchObject({ status: 404 });
    expect(decideResponse({ ...incoming, theyBlocked: true }, "decline")).toMatchObject({ status: 404 });
  });
  test("repeating the same answer is a no-op; the other answer → 409", () => {
    const accepted = { ...base, conversation: conv({ requesterId: THEM, status: "ACCEPTED" as const }) };
    expect(decideResponse(accepted, "accept")).toEqual({ kind: "noop" });
    expect(decideResponse(accepted, "decline")).toMatchObject({ status: 409 });
    const declined = { ...base, conversation: conv({ requesterId: THEM, status: "DECLINED" as const, declinedAt: NOW }) };
    expect(decideResponse(declined, "decline")).toEqual({ kind: "noop" });
    expect(decideResponse(declined, "accept")).toMatchObject({ status: 409 });
  });
  test("requester banned or deleted since → 422 CLOSED", () => {
    expect(decideResponse({ ...incoming, otherAvailable: false }, "accept")).toMatchObject({ status: 422, code: "CLOSED" });
  });
});

describe("viewerStatus: a decline is never shown to the person who was declined (BR-006)", () => {
  test("requester of a declined conversation sees REQUESTED", () => {
    expect(viewerStatus({ requesterId: ME, status: "DECLINED" }, ME)).toBe("REQUESTED");
  });
  test("the decliner sees DECLINED; other statuses pass through", () => {
    expect(viewerStatus({ requesterId: THEM, status: "DECLINED" }, ME)).toBe("DECLINED");
    expect(viewerStatus({ requesterId: ME, status: "ACCEPTED" }, ME)).toBe("ACCEPTED");
  });
});

describe("relationFor (the `relation` field T-07 returns next to a PublicUser)", () => {
  test("self, none, sent, received, chat", () => {
    expect(relationFor({ ...base, otherId: ME, now: NOW })).toBe("self");
    expect(relationFor({ ...base, now: NOW })).toBe("none");
    expect(relationFor({ ...base, conversation: conv({}), now: NOW })).toBe("request_sent");
    expect(relationFor({ ...base, conversation: conv({ requesterId: THEM }), now: NOW })).toBe("request_received");
    expect(relationFor({ ...base, conversation: conv({ status: "ACCEPTED" }), now: NOW })).toBe("chat");
  });
  test("declined me within 7 days → cooldown; after → none; I declined them → none", () => {
    const recent = conv({ status: "DECLINED", declinedAt: NOW });
    expect(relationFor({ ...base, conversation: recent, now: NOW })).toBe("cooldown");
    const old = conv({ status: "DECLINED", declinedAt: new Date(NOW.getTime() - COOLDOWN_MS) });
    expect(relationFor({ ...base, conversation: old, now: NOW })).toBe("none");
    expect(relationFor({ ...base, conversation: conv({ requesterId: THEM, status: "DECLINED", declinedAt: NOW }), now: NOW })).toBe("none");
  });
  test("they blocked me → looks like none (so a request 'sends' silently)", () => {
    expect(relationFor({ ...base, theyBlocked: true, now: NOW })).toBe("none");
  });
});
