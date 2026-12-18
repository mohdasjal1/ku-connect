import { describe, expect, test } from "vitest";
import { addOptimistic, confirmSent, markFailed, mergeServer, receive, retrying, type ThreadMessage } from "./thread";

const ME = "me";
const msg = (id: string, sentAt: string, senderId = "them", body = id): ThreadMessage => ({
  id,
  conversationId: "c",
  senderId,
  body,
  sentAt,
  state: "sent",
});

describe("thread state (S12 live chat, optimistic send, retry)", () => {
  test("mergeServer adds, de-duplicates by id and keeps time order", () => {
    const a = mergeServer([], [msg("2", "2026-12-19T10:02:00Z"), msg("1", "2026-12-19T10:01:00Z")]);
    expect(a.map((m) => m.id)).toEqual(["1", "2"]);
    const b = mergeServer(a, [msg("2", "2026-12-19T10:02:00Z"), msg("3", "2026-12-19T10:03:00Z")]);
    expect(b.map((m) => m.id)).toEqual(["1", "2", "3"]);
  });

  test("optimistic message shows at once as 'sending', then becomes the server message", () => {
    const now = new Date("2026-12-19T10:05:00Z");
    let t = addOptimistic([msg("1", "2026-12-19T10:01:00Z")], { clientId: "c1", senderId: ME, body: "Deal?", conversationId: "c", now });
    expect(t.at(-1)).toMatchObject({ id: "c1", state: "sending", body: "Deal?" });
    t = confirmSent(t, "c1", { id: "srv", conversationId: "c", senderId: ME, body: "Deal?", sentAt: "2026-12-19T10:05:01Z" });
    expect(t.map((m) => [m.id, m.state])).toEqual([
      ["1", "sent"],
      ["srv", "sent"],
    ]);
  });

  test("a failed send keeps the text and can be retried (Q-04 'Not sent, tap to retry')", () => {
    const now = new Date("2026-12-19T10:05:00Z");
    let t = addOptimistic([], { clientId: "c1", senderId: ME, body: "Hi", conversationId: "c", now });
    t = markFailed(t, "c1");
    expect(t[0]).toMatchObject({ state: "failed", body: "Hi" });
    t = retrying(t, "c1");
    expect(t[0].state).toBe("sending");
  });

  test("Realtime insert of someone else's message is added once", () => {
    const t = receive([], msg("9", "2026-12-19T10:09:00Z"), ME);
    expect(receive(t, msg("9", "2026-12-19T10:09:00Z"), ME)).toHaveLength(1);
  });

  test("my own message arriving by Realtime before the POST reply replaces the optimistic copy", () => {
    const now = new Date("2026-12-19T10:05:00Z");
    let t = addOptimistic([], { clientId: "c1", senderId: ME, body: "Same text", conversationId: "c", now });
    t = receive(t, msg("srv", "2026-12-19T10:05:01Z", ME, "Same text"), ME);
    expect(t.map((m) => [m.id, m.state])).toEqual([["srv", "sent"]]);
    // The POST reply then finds the id already there and just drops the optimistic copy.
    t = confirmSent(t, "c1", { id: "srv", conversationId: "c", senderId: ME, body: "Same text", sentAt: "2026-12-19T10:05:01Z" });
    expect(t).toHaveLength(1);
  });
});
