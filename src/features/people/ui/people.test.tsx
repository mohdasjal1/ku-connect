import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SessionProvider } from "@/features/shell/session";
import type { BatchMembersResponse, PeopleResponse, Person } from "../types";
import { Batchmates } from "./Batchmates";
import { Discover } from "./Discover";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const ME = { id: "me", name: "Hira Khan", role: "STUDENT" as const, department: null, batch: null };
const PHARM = "11111111-1111-4111-8111-111111111111";
const STRUCTURE = { faculties: [{ id: "f", name: "Science", departments: [{ id: PHARM, name: "Pharmacy", shortName: "Pharmacy", programs: [] }] }], intakeYears: [2027, 2026] };

const person = (id: string, name: string, relation: Person["relation"], conversationId: string | null = null): Person => ({
  id,
  name,
  relation,
  conversationId,
  department: { id: PHARM, shortName: "Pharmacy" },
  batch: { id: "b", label: "PharmD 2027" },
});

type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown } | undefined;
function routeFetch(handler: Handler) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const r = (url === "/api/structure" ? { status: 200, body: STRUCTURE } : url.includes("unread-count") ? { status: 200, body: { pendingRequests: 0 } } : handler(url, init)) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const RESULTS: PeopleResponse = {
  total: 4,
  nextCursor: null,
  items: [
    person("u1", "Ahmed Raza Khan", "none"),
    person("u2", "Daniyal Hussain", "chat", "c-2"),
    person("u3", "Rabia Naqvi", "request_sent", "c-3"),
    person("u4", "Saad Baig", "cooldown"),
  ],
};

const renderWith = (ui: React.ReactNode) => render(<SessionProvider initial={{ status: "signed-in", me: ME }}>{ui}</SessionProvider>);

describe("Discover (S13)", () => {
  test("before searching: prompt and department chips, no search request", async () => {
    const fetchFn = routeFetch(() => undefined);
    renderWith(<Discover />);
    expect(screen.getByRole("heading", { level: 1, name: "Discover" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Meet people outside your batch" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Pharmacy" })).toBeTruthy();
    expect(fetchFn.mock.calls.some(([u]) => String(u).startsWith("/api/people"))).toBe(false);
  });

  test("picking a department lists students with the action for each relation", async () => {
    const fetchFn = routeFetch((url) => (url.startsWith("/api/people?") ? { status: 200, body: RESULTS } : undefined));
    renderWith(<Discover />);
    fireEvent.click(await screen.findByRole("button", { name: "Pharmacy" }));
    expect(await screen.findByText("Ahmed Raza Khan")).toBeTruthy();
    expect(screen.getByText(/in Pharmacy/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Message Ahmed Raza Khan" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open chat with Daniyal Hussain" }).getAttribute("href")).toBe("/messages/c-2");
    expect(screen.getByText("Request sent")).toBeTruthy();
    expect((screen.getAllByRole("button", { name: /Message/ }).find((b) => (b as HTMLButtonElement).disabled) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("You can't message this person right now")).toBeTruthy();
    const call = fetchFn.mock.calls.map(([u]) => String(u)).find((u) => u.startsWith("/api/people?"))!;
    expect(new URLSearchParams(call.split("?")[1]).get("departmentId")).toBe(PHARM);
  });

  test("Message → composer → Send request: row turns to 'Request sent' and a toast confirms", async () => {
    let posted: unknown;
    routeFetch((url, init) => {
      if (url.startsWith("/api/people?")) return { status: 200, body: RESULTS };
      if (url === "/api/conversations" && init?.method === "POST") {
        posted = JSON.parse(String(init.body));
        return { status: 201, body: { conversation: { id: "c-new" } } };
      }
      return undefined;
    });
    renderWith(<Discover />);
    fireEvent.click(await screen.findByRole("button", { name: "Pharmacy" }));
    fireEvent.click(await screen.findByRole("button", { name: "Message Ahmed Raza Khan" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Message request" })).toBeTruthy();
    expect(within(dialog).getByText("You can send one message. More once Ahmed accepts.")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Your first message"), { target: { value: "Salaam! Any shared electives?" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send request" }));
    expect(await screen.findByText("Request sent to Ahmed")).toBeTruthy();
    expect(posted).toEqual({ toUserId: "u1", body: "Salaam! Any shared electives?" });
    expect(screen.queryByRole("button", { name: "Message Ahmed Raza Khan" })).toBeNull();
    expect(screen.getByLabelText("Request sent to Ahmed Raza Khan")).toBeTruthy();
  });

  test("empty message is refused in the dialog without calling the API", async () => {
    const fetchFn = routeFetch((url) => (url.startsWith("/api/people?") ? { status: 200, body: RESULTS } : undefined));
    renderWith(<Discover />);
    fireEvent.click(await screen.findByRole("button", { name: "Pharmacy" }));
    fireEvent.click(await screen.findByRole("button", { name: "Message Ahmed Raza Khan" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Send request" }));
    expect(await screen.findByText("Write a message.")).toBeTruthy();
    expect(fetchFn.mock.calls.some(([u, i]) => u === "/api/conversations" && (i as RequestInit)?.method === "POST")).toBe(false);
  });

  test("21st request of the day: the daily-limit notice shows (AC15)", async () => {
    routeFetch((url, init) => {
      if (url.startsWith("/api/people?")) return { status: 200, body: RESULTS };
      if (url === "/api/conversations" && init?.method === "POST") return { status: 422, body: { error: { code: "DAILY_LIMIT", message: "Daily request limit reached" } } };
      return undefined;
    });
    renderWith(<Discover />);
    fireEvent.click(await screen.findByRole("button", { name: "Pharmacy" }));
    fireEvent.click(await screen.findByRole("button", { name: "Message Ahmed Raza Khan" }));
    fireEvent.change(screen.getByLabelText("Your first message"), { target: { value: "Hi" } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(await screen.findByText("Daily request limit reached")).toBeTruthy();
    expect(screen.getByText("You can send more tomorrow. Chats you already have still work.")).toBeTruthy();
  });

  test("typing searches by name after a pause; no match shows the no-results state", async () => {
    const fetchFn = routeFetch((url) => (url.startsWith("/api/people?") ? { status: 200, body: { items: [], total: 0, nextCursor: null } } : undefined));
    renderWith(<Discover />);
    fireEvent.change(screen.getByLabelText("Search students by name"), { target: { value: "Shahzaib" } });
    expect(await screen.findByRole("heading", { name: 'No one called "Shahzaib"' })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByRole("heading", { name: "Meet people outside your batch" })).toBeTruthy();
    expect(fetchFn.mock.calls.filter(([u]) => String(u).startsWith("/api/people?"))).toHaveLength(1);
  });
});

describe("Batchmates (S07)", () => {
  const MEMBERS: BatchMembersResponse = {
    total: 3,
    nextCursor: null,
    batch: { id: "b", label: "BSCS 2027", code: "BSCS", intakeYear: 2027, programName: "BS Computer Science", departmentName: "Computer Science (UBIT)", departmentShortName: "UBIT", memberCount: 43 },
    items: [person("u5", "Ayesha Siddiqui", "none"), person("me", "Hira Khan", "self"), person("u6", "Muhammad Ali Shah", "request_received", "c-6")],
  };

  test("header, A to Z list, 'You' for yourself and Reply for an incoming request", async () => {
    routeFetch((url) => (url.startsWith("/api/batch/members") ? { status: 200, body: MEMBERS } : undefined));
    renderWith(<Batchmates />);
    expect(await screen.findByRole("heading", { level: 1, name: /UBIT · BSCS/ })).toBeTruthy();
    expect(screen.getByText("Computer Science · BS Computer Science · 43 members")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Batchmates · 43" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("heading", { name: "A to Z · 3 members" })).toBeTruthy();
    expect(screen.getByText("You")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Reply to Muhammad Ali Shah's request" }).getAttribute("href")).toBe("/messages/c-6");
    expect(screen.getByText("Message anyone. Your first message goes as a request until they accept.")).toBeTruthy();
  });

  test("load error shows a retry", async () => {
    let fail = true;
    routeFetch((url) => (url.startsWith("/api/batch/members") ? (fail ? { status: 500 } : { status: 200, body: MEMBERS }) : undefined));
    renderWith(<Batchmates />);
    const retry = await screen.findByRole("button", { name: "Try again" });
    fail = false;
    await act(async () => fireEvent.click(retry));
    await waitFor(() => expect(screen.getByText("Ayesha Siddiqui")).toBeTruthy());
  });
});
