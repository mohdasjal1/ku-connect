import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SessionProvider } from "@/features/shell/session";
import type { ChatResponse, ChatView, MessageView } from "../types";
import { Chat } from "./Chat";
import type { LiveHandlers, Subscribe } from "./realtime";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/messages/c1" }));

// The fixtures are dated 19 Dec 2026; pin the clock so "Today" does not depend on the day the tests run.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T12:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  push.mockReset();
});

const ME = { id: "me", name: "Hira Khan", role: "STUDENT" as const, department: null, batch: null };
const OTHER = { id: "u2", name: "Rabia Naqvi", department: { id: "d", shortName: "Pharmacy" }, batch: { id: "b", label: "PharmD 2027" } };

function conv(over: Partial<ChatView> = {}): ChatView {
  return {
    id: "c1",
    status: "ACCEPTED",
    iAmRequester: true,
    other: OTHER,
    lastMessage: null,
    updatedAt: "2026-12-19T10:00:00.000Z",
    acceptedAt: new Date().toISOString(), // the screen says "Today", so the fixture must be today
    blockedByMe: false,
    closed: false,
    ...over,
  };
}
const m = (id: string, senderId: string, body: string, sentAt = "2026-12-19T09:30:00.000Z"): MessageView => ({ id, conversationId: "c1", senderId, body, sentAt });

type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown } | undefined;
function routeFetch(handler: Handler) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const r = handler(url, init) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
const reply = (c: ChatView, messages: MessageView[]): { status: number; body: ChatResponse } => ({ status: 200, body: { conversation: c, messages, nextBefore: null } });

function renderChat(subscribe: Subscribe = () => () => {}) {
  return render(
    <SessionProvider initial={{ status: "signed-in", me: ME }}>
      <Chat conversationId="c1" subscribe={subscribe} />
    </SessionProvider>,
  );
}

describe("Chat (S12)", () => {
  test("my request pending: no composer, the waiting footer names them (Q-27)", async () => {
    routeFetch((url) => (url === "/api/conversations/c1" ? reply(conv({ status: "REQUESTED", acceptedAt: null }), [m("1", "me", "Hi Rabia")]) : undefined));
    renderChat();
    expect(await screen.findByText("Waiting for Rabia to accept")).toBeTruthy();
    expect(screen.getByText("You can send more once they accept your request.")).toBeTruthy();
    expect(screen.queryByLabelText("Message")).toBeNull();
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    expect(screen.getByText(/^Request sent · /)).toBeTruthy();
  });

  test("live chat: send shows the bubble at once; a failed send offers retry, and retry sends again", async () => {
    let sends = 0;
    const fetchFn = routeFetch((url, init) => {
      if (url === "/api/conversations/c1") return reply(conv(), [m("1", "u2", "Hello")]);
      if (url === "/api/conversations/c1/messages" && init?.method === "POST") {
        sends += 1;
        if (sends === 1) throw new TypeError("offline");
        const body = JSON.parse(String(init.body)) as { body: string; clientId: string };
        return { status: 201, body: { ...m("srv", "me", body.body, "2026-12-19T10:01:00.000Z"), clientId: body.clientId } };
      }
      if (url === "/api/conversations/unread-count") return { status: 200, body: { pendingRequests: 0 } };
      return undefined;
    });
    renderChat();
    expect(await screen.findByText("Hello")).toBeTruthy();
    expect(screen.getByText("Request accepted · Today")).toBeTruthy();

    const send = screen.getByRole("button", { name: "Send message" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true); // nothing typed yet
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Are you on the 7th?" } });
    fireEvent.click(send);

    expect(screen.getByText("Are you on the 7th?")).toBeTruthy();
    const retry = await screen.findByRole("button", { name: "Not sent, tap to retry" });
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Not sent, tap to retry" })).toBeNull());
    expect(screen.getAllByText("Are you on the 7th?")).toHaveLength(1);
    const posts = fetchFn.mock.calls.filter(([u, i]) => u === "/api/conversations/c1/messages" && (i as RequestInit)?.method === "POST");
    expect(posts).toHaveLength(2);
    // the retry reuses the same clientId, so the server can de-duplicate
    const ids = posts.map(([, i]) => (JSON.parse(String((i as RequestInit).body)) as { clientId: string }).clientId);
    expect(ids[0]).toBe(ids[1]);
  });

  test("Realtime: a new message from them appears without reloading (AC12)", async () => {
    routeFetch((url) => {
      if (url === "/api/conversations/c1") return reply(conv(), [m("1", "u2", "Hello")]);
      if (url === "/api/conversations/unread-count") return { status: 200, body: { pendingRequests: 0 } };
      return undefined;
    });
    let handlers: LiveHandlers | undefined;
    const subscribe = vi.fn<Subscribe>((_id, h) => {
      handlers = h;
      return () => {};
    });
    renderChat(subscribe);
    await screen.findByText("Hello");
    await waitFor(() => expect(subscribe).toHaveBeenCalledWith("c1", expect.anything()));
    act(() => handlers!.onInsert(m("2", "u2", "Yes, 8am point", "2026-12-19T10:02:00.000Z")));
    expect(screen.getByText("Yes, 8am point")).toBeTruthy();
    act(() => handlers!.onInsert(m("2", "u2", "Yes, 8am point", "2026-12-19T10:02:00.000Z")));
    expect(screen.getAllByText("Yes, 8am point")).toHaveLength(1);
  });

  test("incoming request: neutral line, Accept turns it into a chat with a composer", async () => {
    let accepted = false;
    routeFetch((url, init) => {
      if (url === "/api/conversations/c1")
        return accepted ? reply(conv({ iAmRequester: false }), [m("1", "u2", "Salam! Same batch?")]) : reply(conv({ status: "REQUESTED", iAmRequester: false, acceptedAt: null }), [m("1", "u2", "Salam! Same batch?")]);
      if (url === "/api/conversations/c1/accept" && init?.method === "POST") {
        accepted = true;
        return { status: 200, body: {} };
      }
      if (url === "/api/conversations/unread-count") return { status: 200, body: { pendingRequests: 0 } };
      return undefined;
    });
    renderChat();
    expect(await screen.findByText("Salam! Same batch?")).toBeTruthy();
    expect(screen.getByText("They can't send more until you accept. If you decline, they aren't told.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(await screen.findByLabelText("Message")).toBeTruthy();
  });

  test("decline goes back to Requests", async () => {
    routeFetch((url, init) => {
      if (url === "/api/conversations/c1") return reply(conv({ status: "REQUESTED", iAmRequester: false, acceptedAt: null }), [m("1", "u2", "Hi")]);
      if (url === "/api/conversations/c1/decline" && init?.method === "POST") return { status: 204 };
      if (url === "/api/conversations/unread-count") return { status: 200, body: { pendingRequests: 0 } };
      return undefined;
    });
    renderChat();
    fireEvent.click(await screen.findByRole("button", { name: "Decline" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/messages/requests"));
  });

  test("block: confirm dialog copy, then the blocked state with Unblock", async () => {
    let blocked = false;
    const fetchFn = routeFetch((url, init) => {
      if (url === "/api/conversations/c1") return reply(conv({ blockedByMe: blocked }), [m("1", "u2", "Hello")]);
      if (url === "/api/blocks" && init?.method === "POST") {
        blocked = true;
        return { status: 201, body: {} };
      }
      if (url === "/api/conversations/unread-count") return { status: 200, body: { pendingRequests: 0 } };
      return undefined;
    });
    renderChat();
    fireEvent.click(await screen.findByRole("button", { name: "More options for Rabia Naqvi" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Block Rabia" }));
    expect(screen.getByRole("heading", { name: "Block Rabia Naqvi?" })).toBeTruthy();
    expect(screen.getByText("Their posts on walls stay visible. They aren't told you blocked them.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Block" }));
    expect(await screen.findByText("You blocked Rabia Naqvi")).toBeTruthy();
    expect(screen.getByText("Neither of you can message the other.")).toBeTruthy();
    expect(screen.queryByLabelText("Message")).toBeNull();
    const post = fetchFn.mock.calls.find(([u]) => u === "/api/blocks");
    expect(JSON.parse(String((post![1] as RequestInit).body))).toEqual({ userId: "u2" });
  });

  test("closed conversation (other student removed): no composer, closed line", async () => {
    routeFetch((url) => (url === "/api/conversations/c1" ? reply(conv({ closed: true, other: { id: null, name: "Removed student", department: null, batch: null } }), []) : undefined));
    renderChat();
    expect(await screen.findByText("This conversation is closed.")).toBeTruthy();
    expect(screen.queryByLabelText("Message")).toBeNull();
    expect(screen.queryByRole("button", { name: /More options/ })).toBeNull();
  });

  test("unknown chat → not available state", async () => {
    routeFetch((url) => (url === "/api/conversations/c1" ? { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } } : undefined));
    renderChat();
    expect(await screen.findByRole("heading", { name: "This chat isn't available" })).toBeTruthy();
  });
});
