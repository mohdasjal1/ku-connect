import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { BatchInfo } from "@/features/people/types";
import { SessionProvider } from "@/features/shell/session";
import type { HomePost, HomeTrip, Section } from "../types";
import { Home } from "./Home";
import { HomeView, type HomeViewProps } from "./HomeView";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const NOW = new Date("2026-12-19T20:00:00+05:00");
const ready = <T,>(data: T): Section<T> => ({ status: "ready", data });
const LOADING = { status: "loading" } as const;
const ERROR = { status: "error" } as const;

const BATCH: BatchInfo = {
  id: "b1",
  label: "BSCS 2027",
  code: "BSCS",
  intakeYear: 2027,
  programName: "BS Computer Science",
  departmentName: "Computer Science (UBIT)",
  departmentShortName: "UBIT",
  memberCount: 43,
};
const post = (id: string, title: string, extra: Partial<HomePost> = {}): HomePost => ({
  id,
  title,
  authorName: "Ayesha Siddiqui",
  replyCount: 14,
  answered: false,
  createdAt: "2026-12-19T13:00:00Z",
  ...extra,
});
const TRIP: HomeTrip = {
  fromLabel: "Gulshan Block 13",
  toLabel: "UBIT",
  totalMinutes: 64,
  fareRs: 100,
  legs: [
    { mode: "chingchi", label: "Blk 13", minutes: 10 },
    { mode: "walk", label: "Walk", minutes: 18 },
  ],
};

const DEFAULT: HomeViewProps = {
  heading: "Good evening, Hira",
  lede: "Classes start in 21 days. 42 batchmates are already here.",
  batch: ready(BATCH),
  requests: ready({ count: 2, people: [{ name: "Sana Qureshi", department: "Mass Comm" }, { name: "Usman Raza", department: "BBA" }] }),
  batchPosts: ready([post("p1", "Who's coming from Gulshan on the 7th?"), post("p2", "Is 8 GB RAM enough for first semester?")]),
  deptPosts: ready([post("d1", "Which office handles ID cards?", { answered: true, replyCount: 3 })]),
  trip: ready(TRIP),
  onRetry: () => {},
  now: NOW,
};

describe("HomeView (S05)", () => {
  test("default: greeting, requests banner, batch posts, trip, department wall", () => {
    render(<HomeView {...DEFAULT} />);
    expect(screen.getByRole("heading", { level: 1, name: "Good evening, Hira" })).toBeTruthy();
    expect(screen.getByText("Classes start in 21 days. 42 batchmates are already here.")).toBeTruthy();

    const requests = screen.getByRole("region", { name: "Message requests" });
    expect(within(requests).getByRole("heading", { name: "2 message requests" })).toBeTruthy();
    expect(within(requests).getByText("Sana Qureshi (Mass Comm) and Usman Raza (BBA) want to chat.")).toBeTruthy();
    expect(within(requests).getByRole("link", { name: "Review 2 message requests" }).getAttribute("href")).toBe("/messages/requests");

    const batch = screen.getByRole("region", { name: /UBIT · BSCS/ });
    expect(within(batch).getByText("2027").className).toContain("kc-stamp");
    expect(within(batch).getByRole("link", { name: "Open wall" }).getAttribute("href")).toBe("/batch");
    expect(within(batch).getByRole("link", { name: /Who's coming from Gulshan/ }).getAttribute("href")).toBe("/posts/p1");
    expect(within(batch).getAllByText("Ayesha Siddiqui · 14 replies · 2h")).toHaveLength(2);

    const trip = screen.getByRole("region", { name: "Gulshan Block 13 to UBIT" });
    expect(within(trip).getByText("About 64 min · about Rs 100 · 2 legs")).toBeTruthy();
    expect(within(trip).getByRole("link", { name: "Change my trip" }).getAttribute("href")).toBe("/trip");
    expect(within(trip).getByText("Blk 13").className).toContain("kc-plate-chingchi");

    const dept = screen.getByRole("region", { name: "Computer Science" });
    expect(within(dept).getByText("Ayesha Siddiqui · Answered · 3 replies · 2h")).toBeTruthy();

    expect(screen.getByRole("link", { name: /First things first/ }).getAttribute("href")).toBe("/guide");
    expect(screen.queryByRole("region", { name: "Message requests", hidden: false })).toBeTruthy();
    expect(screen.queryByText(/No requests yet/)).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  test("new account (empty): first-post prompt, trip prompt, no-requests card, no department card", () => {
    render(<HomeView {...DEFAULT} requests={ready({ count: 0, people: [] })} batchPosts={ready([])} deptPosts={ready([])} trip={ready(null)} />);
    expect(screen.queryByRole("heading", { name: /message requests?$/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "Nobody has posted yet." })).toBeTruthy();
    expect(screen.getByText("You're one of the first 43. Say hi and tell people where you're from.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Write the first post" }).getAttribute("href")).toBe("/batch");
    expect(screen.getByRole("heading", { name: "Where are you coming from?" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan my trip" }).getAttribute("href")).toBe("/trip");
    expect(screen.getByRole("link", { name: "Discover students" }).getAttribute("href")).toBe("/discover");
    expect(screen.queryByText("Department wall")).toBeNull();
  });

  test("requests card is not drawn when the count is 0 on an active account", () => {
    render(<HomeView {...DEFAULT} requests={ready({ count: 0, people: [] })} />);
    expect(screen.queryByRole("region", { name: "Message requests" })).toBeNull();
    expect(screen.queryByText(/No requests yet/)).toBeNull();
  });

  test("loading: skeleton cards announced, no content", () => {
    render(<HomeView {...DEFAULT} heading={null} lede={null} batch={LOADING} requests={LOADING} batchPosts={LOADING} deptPosts={LOADING} trip={LOADING} />);
    expect(screen.getByRole("heading", { level: 1, name: "Home" })).toBeTruthy();
    expect(screen.getByRole("status", { name: "Loading your batch" })).toBeTruthy();
    expect(screen.getByRole("status", { name: "Loading your trip" })).toBeTruthy();
    expect(screen.getAllByRole("status", { name: "Loading department wall" })).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Open wall" })).toBeNull();
  });

  test("error: each card shows its notice, and Retry reloads only that card", () => {
    const onRetry = vi.fn();
    render(<HomeView {...DEFAULT} batchPosts={ERROR} trip={ERROR} requests={ERROR} onRetry={onRetry} />);
    expect(screen.getByText("We couldn't load batch posts.")).toBeTruthy();
    expect(screen.getByText("We couldn't load your saved trip.")).toBeTruthy();
    expect(screen.getByText("We couldn't load your message requests.")).toBeTruthy();
    const buttons = screen.getAllByRole("button", { name: "Retry" });
    expect(buttons).toHaveLength(3);
    buttons.forEach((b) => fireEvent.click(b));
    expect(onRetry.mock.calls.map((c) => c[0]).sort()).toEqual(["batchPosts", "requests", "trip"]);
    // The rest of the page still works.
    expect(screen.getByRole("region", { name: "Computer Science" })).toBeTruthy();
  });
});

describe("Home (data)", () => {
  const ME = { id: "me", name: "Hira Khan", role: "STUDENT" as const, department: { id: "dep-1", shortName: "UBIT" }, batch: { id: "b1", label: "BSCS 2027" } };

  function routeFetch(requests: { status: number; body?: unknown }) {
    const fn = vi.fn(async (url: string) => {
      const r = url.startsWith("/api/batch/members")
        ? { status: 200, body: { items: [], total: 0, nextCursor: null, batch: BATCH } }
        : url.startsWith("/api/conversations?tab=requests")
          ? requests
          : url.includes("unread-count")
            ? { status: 200, body: { pendingRequests: 1 } }
            : { status: 404 };
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
    });
    vi.stubGlobal("fetch", fn);
    return fn;
  }

  test("reads the real batch and requests APIs; countdown from config", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLASSES_START_DATE", "2027-01-09");
    const other = { id: "u2", name: "Sana Qureshi", department: { id: "d", shortName: "Mass Comm" }, batch: null };
    routeFetch({ status: 200, body: { items: [{ id: "c1", status: "REQUESTED", iAmRequester: false, other, lastMessage: null, updatedAt: "", acceptedAt: null }], nextCursor: null, requestCount: 1 } });
    render(
      <SessionProvider initial={{ status: "signed-in", me: ME }}>
        <Home now={NOW} />
      </SessionProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Good evening, Hira" })).toBeTruthy();
    expect(await screen.findByText("Sana Qureshi (Mass Comm) wants to chat.")).toBeTruthy();
    expect(screen.getByText("Classes start in 21 days. 42 batchmates are already here.")).toBeTruthy();
    expect(await screen.findByRole("region", { name: /UBIT · BSCS/ })).toBeTruthy();
  });

  test("Q-05: no start date configured hides the countdown", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLASSES_START_DATE", "");
    routeFetch({ status: 200, body: { items: [], nextCursor: null, requestCount: 0 } });
    render(
      <SessionProvider initial={{ status: "signed-in", me: ME }}>
        <Home now={NOW} />
      </SessionProvider>,
    );
    expect(await screen.findByText("42 batchmates are already here.")).toBeTruthy();
    expect(screen.queryByText(/Classes start/)).toBeNull();
  });

  test("a failing source shows Retry, and Retry reads it again", async () => {
    const fetch = routeFetch({ status: 500 });
    render(
      <SessionProvider initial={{ status: "signed-in", me: ME }}>
        <Home now={NOW} />
      </SessionProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(fetch.mock.calls.filter(([u]) => String(u).startsWith("/api/conversations?tab=requests"))).toHaveLength(2));
  });
});
