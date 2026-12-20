import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { AdminReportsResponse, ReportItem } from "../types";
import { AdminReports, wallLabel } from "./AdminReports";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const HOUR = 3_600_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

const item = (targetType: ReportItem["targetType"], targetId: string, extra: Partial<ReportItem> = {}): ReportItem => ({
  targetType,
  targetId,
  postId: `post-of-${targetId}`,
  wall: { scope: "general", id: null, name: "General" },
  excerpt: "Only idiots take the point bus.",
  author: { id: `author-${targetId}`, name: "Faraz Ahmed", department: null, batch: null, status: "active" },
  count: 1,
  createdAt: ago(2 * HOUR),
  lastReportedAt: ago(HOUR),
  status: "open",
  ...extra,
});

const OPEN: AdminReportsResponse = {
  openCount: 2,
  items: [
    item("reply", "r1", { count: 3 }),
    item("post", "p1", {
      count: 1,
      wall: { scope: "department", id: "d1", name: "Pharmacy" },
      excerpt: "Selling past papers: WhatsApp 0300-555-0142",
      author: { id: "author-p1", name: "Kamran Shah", department: null, batch: null, status: "active" },
    }),
  ],
};
const RESOLVED: AdminReportsResponse = {
  openCount: 2,
  items: [item("post", "p9", { status: "removed", count: 2 }), item("reply", "r9", { status: "dismissed" })],
};

type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown } | undefined;
function routeFetch(handler: Handler) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const r = handler(url, init) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const standard: Handler = (url, init) => {
  if (url === "/api/admin/reports?status=open") return { status: 200, body: OPEN };
  if (url === "/api/admin/reports?status=resolved") return { status: 200, body: RESOLVED };
  if (init?.method === "POST" && /^\/api\/admin\/reports\/(post|reply)\/\w+\/(remove|dismiss)$/.test(url)) return { status: 204 };
  return undefined;
};

const cards = () => screen.getAllByRole("article");

describe("S21 Admin · Reports", () => {
  test("queue: Open · N tab, one card per item with type, wall · age, count, author, excerpt and actions", async () => {
    routeFetch(standard);
    render(<AdminReports />);
    expect(screen.getByRole("heading", { level: 1, name: "Reports" })).toBeTruthy();
    expect(await screen.findByRole("radio", { name: "Open · 2" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Resolved" })).toBeTruthy();

    const [first, second] = cards();
    expect(within(first).getByText("Reply")).toBeTruthy();
    expect(within(first).getByText("General wall · 2h")).toBeTruthy();
    expect(within(first).getByText("3 reports")).toBeTruthy();
    expect(within(first).getByText("Faraz Ahmed")).toBeTruthy();
    expect(within(first).getByText("Only idiots take the point bus.")).toBeTruthy();
    expect(within(second).getByText("Pharmacy wall · 2h")).toBeTruthy();
    expect(within(second).getByText("1 report")).toBeTruthy();
    expect(within(first).getByRole("button", { name: "Remove content" })).toBeTruthy();
    expect(within(first).getByRole("button", { name: "Dismiss" })).toBeTruthy();
    expect(within(first).getByRole("link", { name: /View author/ }).getAttribute("href")).toBe("/admin/users?user=author-r1");
    // Q-01: no reasons line.
    expect(screen.queryByText(/Reasons given/)).toBeNull();
  });

  test("remove: the card goes, the count drops, a toast says it is hidden for everyone", async () => {
    const fetch = routeFetch(standard);
    render(<AdminReports />);
    const [first] = await screen.findAllByRole("article");
    fireEvent.click(within(first).getByRole("button", { name: "Remove content" }));
    expect(await screen.findByText("Reply removed. It's hidden for everyone.")).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith("/api/admin/reports/reply/r1/remove", expect.objectContaining({ method: "POST" }));
    expect(cards()).toHaveLength(1);
    expect(screen.getByRole("radio", { name: "Open · 1" })).toBeTruthy();
  });

  test("dismiss: the card goes with a toast; a failed action keeps the card and says so", async () => {
    let fail = true;
    routeFetch((url, init) => (url.endsWith("/p1/dismiss") && fail ? { status: 500, body: { error: { code: "X", message: "x" } } } : standard(url, init)));
    render(<AdminReports />);
    await screen.findAllByRole("article");
    const post = cards()[1];
    fireEvent.click(within(post).getByRole("button", { name: "Dismiss" }));
    expect(await within(post).findByText("That didn't go through. Try again.")).toBeTruthy();
    expect(cards()).toHaveLength(2);

    fail = false;
    fireEvent.click(within(post).getByRole("button", { name: "Dismiss" }));
    expect(await screen.findByText("Reports dismissed. The post stays up.")).toBeTruthy();
    expect(cards()).toHaveLength(1);
  });

  test("resolved tab: Removed / Dismissed instead of actions", async () => {
    routeFetch(standard);
    render(<AdminReports />);
    fireEvent.click(await screen.findByRole("radio", { name: "Resolved" }));
    await waitFor(() => expect(screen.getAllByRole("article")[0].textContent).toContain("Removed"));
    const [removed, dismissed] = cards();
    expect(within(removed).getByText("2 reports")).toBeTruthy();
    expect(within(dismissed).getByText("Dismissed")).toBeTruthy();
    expect(within(removed).queryByRole("button", { name: "Remove content" })).toBeNull();
    expect(within(removed).getByRole("link", { name: /View author/ })).toBeTruthy();
  });

  test("empty queue: 'No reports waiting'", async () => {
    routeFetch((url) => (url.startsWith("/api/admin/reports?") ? { status: 200, body: { items: [], openCount: 0 } } : undefined));
    render(<AdminReports />);
    expect(await screen.findByRole("heading", { name: "No reports waiting" })).toBeTruthy();
    expect(screen.getByText("New reports from students show up here.")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Open" })).toBeTruthy();
  });

  test("error with retry; loading skeleton first", async () => {
    let ok = false;
    routeFetch((url, init) => (ok ? standard(url, init) : { status: 500, body: { error: { code: "X", message: "x" } } }));
    render(<AdminReports />);
    expect(screen.getByRole("status", { name: "Loading reports" })).toBeTruthy();
    expect(await screen.findByText("Reports didn't load.")).toBeTruthy();
    ok = true;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findAllByRole("article")).toHaveLength(2);
  });
});

describe("wallLabel", () => {
  test("as drawn: General wall, Pharmacy wall, BSCS 2027 batch wall", () => {
    expect(wallLabel({ scope: "general", id: null, name: "General" })).toBe("General wall");
    expect(wallLabel({ scope: "department", id: "d", name: "Computer Science (UBIT)" })).toBe("Computer Science wall");
    expect(wallLabel({ scope: "batch", id: "b", name: "BSCS 2027" })).toBe("BSCS 2027 batch wall");
  });
});
