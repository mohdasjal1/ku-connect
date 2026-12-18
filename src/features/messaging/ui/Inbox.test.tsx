import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SessionProvider } from "@/features/shell/session";
import type { InboxResponse } from "../types";
import { Inbox } from "./Inbox";

let pathname = "/messages";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

afterEach(() => vi.unstubAllGlobals());

const ME = { id: "me", name: "Hira Khan", role: "STUDENT" as const, department: null, batch: null };
const REQUEST: InboxResponse = {
  requestCount: 1,
  nextCursor: null,
  items: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      status: "REQUESTED",
      iAmRequester: false,
      other: { id: "u2", name: "Rabia Naqvi", department: { id: "d", shortName: "Pharmacy" }, batch: { id: "b", label: "PharmD 2027" } },
      lastMessage: null,
      updatedAt: new Date().toISOString(),
      acceptedAt: null,
    },
  ],
};

function stub(byTab: Record<string, InboxResponse>) {
  const fn = vi.fn(async (url: string) => {
    if (url.includes("unread-count")) return new Response(JSON.stringify({ pendingRequests: 1 }), { status: 200 });
    const tab = new URL(url, "http://x").searchParams.get("tab") ?? "chats";
    return new Response(JSON.stringify(byTab[tab]), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const ui = () => (
  <SessionProvider initial={{ status: "signed-in", me: ME }}>
    <Inbox />
  </SessionProvider>
);

describe("Inbox (S11)", () => {
  test("Requests tab: count badge and rows with department · batch", async () => {
    pathname = "/messages/requests";
    stub({ requests: REQUEST });
    render(ui());
    expect(await screen.findByText("Pharmacy · PharmD 2027")).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Requests\s*1\s*new$/ }).getAttribute("aria-current")).toBe("page");
  });

  test("opening a request keeps the Requests tab selected", async () => {
    pathname = "/messages/requests";
    const fetchFn = stub({ requests: REQUEST, chats: { items: [], nextCursor: null, requestCount: 1 } });
    const { rerender } = render(ui());
    await screen.findByText("Rabia Naqvi");
    pathname = `/messages/${REQUEST.items[0].id}`;
    rerender(ui());
    expect(screen.getByRole("link", { name: /^Requests/ }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("Rabia Naqvi").closest("a")?.getAttribute("aria-current")).toBe("page");
    const lists = fetchFn.mock.calls.map(([u]) => String(u)).filter((u) => u.includes("tab="));
    expect(lists.every((u) => u.includes("tab=requests"))).toBe(true);
  });

  test("empty Chats shows the S11 empty state", async () => {
    pathname = "/messages";
    stub({ chats: { items: [], nextCursor: null, requestCount: 0 } });
    render(ui());
    expect(await screen.findByRole("heading", { name: "No chats yet" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Discover students" }).getAttribute("href")).toBe("/discover");
  });
});
