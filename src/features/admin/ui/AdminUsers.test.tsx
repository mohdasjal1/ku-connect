import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { AdminUserDetail, AdminUserRow, AdminUsersResponse } from "../types";
import { AdminUsers, BAN_HELP } from "./AdminUsers";

afterEach(() => vi.unstubAllGlobals());

const row = (id: string, name: string, extra: Partial<AdminUserRow> = {}): AdminUserRow => ({
  id,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@gmail.com`,
  department: { id: "d", name: "Applied Physics", shortName: "Physics" },
  batch: { id: "b", label: "BS 2026" },
  createdAt: "2026-12-01T05:00:00.000Z",
  status: "active",
  reportCount: 0,
  ...extra,
});

const LIST: AdminUsersResponse = {
  total: 1284,
  nextCursor: "3",
  items: [row("u1", "Hira Khan"), row("u2", "Faraz Ahmed", { reportCount: 3 }), row("u3", "Zoya Kazmi", { status: "banned" })],
};
const FARAZ: AdminUserDetail = { ...LIST.items[1], reports: { posts: 1, replies: 2 }, bannedAt: null, voucher: { url: "https://storage.example/v.png?token=x", mimeType: "image/png" } };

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
  if (url.startsWith("/api/admin/users?")) return { status: 200, body: LIST };
  if (url === "/api/admin/users/u2") return { status: 200, body: { user: FARAZ } };
  if (url === "/api/admin/users/u2/ban" && init?.method === "POST") return { status: 200, body: { status: "banned" } };
  if (url === "/api/admin/users/u2/unban" && init?.method === "POST") return { status: 200, body: { status: "active" } };
  return undefined;
};

describe("S20 Admin · Users", () => {
  test("list: columns, status pills, count line", async () => {
    routeFetch(standard);
    render(<AdminUsers />);
    expect(screen.getByRole("heading", { level: 1, name: "Users" })).toBeTruthy();
    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Name", "Email", "Department · batch", "Joined", "Status"]);
    expect(within(table).getByText("hira@gmail.com")).toBeTruthy();
    expect(within(table).getAllByText("Applied Physics · BS 2026")).toHaveLength(3);
    expect(within(table).getAllByText("1 Dec 2026")).toHaveLength(3);
    expect(within(table).getByText("Active")).toBeTruthy();
    expect(within(table).getByText("3 reports")).toBeTruthy();
    expect(within(table).getByText("Banned")).toBeTruthy();
    expect(screen.getByText(/1,284 students · showing 3/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show more" })).toBeTruthy();
  });

  test("search and status filter go to the API", async () => {
    const fetchFn = routeFetch(standard);
    render(<AdminUsers />);
    await screen.findByRole("table");
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "banned" } });
    fireEvent.change(screen.getByLabelText("Search by name or email"), { target: { value: "zoya" } });
    await waitFor(() => {
      const last = String(fetchFn.mock.calls.at(-1)![0]);
      const p = new URLSearchParams(last.split("?")[1]);
      expect([p.get("q"), p.get("status")]).toEqual(["zoya", "banned"]);
    });
  });

  test("open a user: details, reports breakdown with View, voucher image", async () => {
    routeFetch(standard);
    render(<AdminUsers />);
    fireEvent.click(await screen.findByRole("button", { name: "Faraz Ahmed" }));
    const panel = await screen.findByRole("region", { name: "Details: Faraz Ahmed" });
    expect(within(panel).getByRole("heading", { name: "Faraz Ahmed" })).toBeTruthy();
    expect(within(panel).getByText("faraz@gmail.com")).toBeTruthy();
    expect(within(panel).getByText("3 (2 replies, 1 post)")).toBeTruthy();
    expect(within(panel).getByRole("link", { name: "View reports" }).getAttribute("href")).toBe("/admin/reports");
    expect(within(panel).getByRole("img", { name: "Fee voucher uploaded by Faraz Ahmed" }).getAttribute("src")).toBe(FARAZ.voucher!.url);
    expect(within(panel).getByText(BAN_HELP)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Faraz Ahmed" }).getAttribute("aria-current")).toBe("true");
  });

  test("?user={id} (S21 View author) opens that user's details on load", async () => {
    routeFetch(standard);
    window.history.pushState({}, "", "/admin/users?user=u2");
    try {
      render(<AdminUsers />);
      expect(await screen.findByRole("region", { name: "Details: Faraz Ahmed" })).toBeTruthy();
    } finally {
      window.history.pushState({}, "", "/");
    }
  });

  test("Ban user → confirm → banned state, list pill and toast; Unban reverts", async () => {
    const fetchFn = routeFetch(standard);
    render(<AdminUsers />);
    fireEvent.click(await screen.findByRole("button", { name: "Faraz Ahmed" }));
    const panel = await screen.findByRole("region", { name: "Details: Faraz Ahmed" });
    fireEvent.click(within(panel).getByRole("button", { name: "Ban user" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Ban Faraz Ahmed?" })).toBeTruthy();
    expect(within(dialog).getByText(/won't be able to log in/)).toBeTruthy();
    await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Ban user" })));
    expect(await screen.findByText("Faraz Ahmed is banned")).toBeTruthy();
    expect(within(panel).getByText(/^Banned \d+ \w+ \d{4}$/)).toBeTruthy();
    expect(within(screen.getByRole("table")).getAllByText("Banned")).toHaveLength(2);
    expect(fetchFn.mock.calls.some(([u, i]) => u === "/api/admin/users/u2/ban" && (i as RequestInit).method === "POST")).toBe(true);

    await act(async () => fireEvent.click(within(panel).getByRole("button", { name: "Unban" })));
    expect(await screen.findByText("Faraz Ahmed is unbanned")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Ban user" })).toBeTruthy();
  });

  test("failed ban shows an error and keeps the user active", async () => {
    routeFetch((url, init) => (url.endsWith("/ban") ? { status: 500, body: { error: { code: "INTERNAL", message: "x" } } } : standard(url, init)));
    render(<AdminUsers />);
    fireEvent.click(await screen.findByRole("button", { name: "Faraz Ahmed" }));
    const panel = await screen.findByRole("region", { name: "Details: Faraz Ahmed" });
    fireEvent.click(within(panel).getByRole("button", { name: "Ban user" }));
    await act(async () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Ban user" })));
    expect(await screen.findByText("The ban didn't go through. Try again.")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Ban user" })).toBeTruthy();
  });

  test("PDF voucher opens as a link; no voucher says so", async () => {
    routeFetch((url, init) => {
      if (url === "/api/admin/users/u2") return { status: 200, body: { user: { ...FARAZ, voucher: { url: "https://storage.example/v.pdf?token=x", mimeType: "application/pdf" } } } };
      if (url === "/api/admin/users/u1") return { status: 200, body: { user: { ...FARAZ, ...LIST.items[0], reports: { posts: 0, replies: 0 }, voucher: null } } };
      return standard(url, init);
    });
    render(<AdminUsers />);
    fireEvent.click(await screen.findByRole("button", { name: "Faraz Ahmed" }));
    expect((await screen.findByRole("link", { name: "Open the voucher (PDF)" })).getAttribute("target")).toBe("_blank");
    fireEvent.click(screen.getByRole("button", { name: "Hira Khan" }));
    expect(await screen.findByText("No voucher on file.")).toBeTruthy();
    expect(screen.getByText("None")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "View reports" })).toBeNull();
  });

  test("empty results and load error with retry", async () => {
    let fail = true;
    routeFetch((url) => (url.startsWith("/api/admin/users?") ? (fail ? { status: 500 } : { status: 200, body: { items: [], total: 0, nextCursor: null } }) : undefined));
    render(<AdminUsers />);
    const retry = await screen.findByRole("button", { name: "Try again" });
    fail = false;
    await act(async () => fireEvent.click(retry));
    expect(await screen.findByRole("heading", { name: "No students yet" })).toBeTruthy();
  });
});
