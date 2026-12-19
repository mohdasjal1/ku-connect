import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { WallListResponse } from "../types";
import { summary } from "./fixtures.test-utils";
import { WallFeed } from "./WallFeed";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const WALL: WallListResponse["wall"] = { scope: "GENERAL", id: null, name: "General", memberCount: null, department: null, program: null };
const list = (items = [summary()], nextCursor: string | null = null): WallListResponse => ({ wall: WALL, items, nextCursor });

type Reply = { status: number; body?: unknown };
function stub(handler: (url: string) => Reply | Promise<Reply>) {
  const fn = vi.fn(async (url: string) => {
    const r = await handler(url);
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

// Titles with a search highlight split into <mark>s; jsdom leaves <mark> out of the accessible name.
const linkTexts = () => screen.queryAllByRole("link").map((a) => a.textContent);

const feed = (extra: Partial<Parameters<typeof WallFeed>[0]> = {}) => (
  <WallFeed
    endpoint="/api/walls/general/posts"
    newPostHref="/posts/new?wall=general"
    askLabel="Ask on the general wall"
    withDepartment
    canVote
    empty={<p>Nothing here</p>}
    {...extra}
  />
);

describe("WallFeed (S06/S10 lists)", () => {
  test("loads newest first, shows cards and the end line", async () => {
    const fn = stub(() => ({ status: 200, body: list() }));
    render(feed());
    expect(await screen.findByRole("link", { name: "Best canteen near UBIT?" })).toBeTruthy();
    expect(String(fn.mock.calls[0][0])).toBe("/api/walls/general/posts?sort=newest&limit=20");
    expect(screen.getByText("You've reached the first post on this wall.")).toBeTruthy();
  });

  test("Most upvoted asks for sort=top", async () => {
    const fn = stub(() => ({ status: 200, body: list() }));
    render(feed());
    await screen.findByRole("link", { name: "Best canteen near UBIT?" });
    fireEvent.click(screen.getByRole("radio", { name: "Most upvoted" }));
    await waitFor(() => expect(fn.mock.calls.some(([u]) => String(u).includes("sort=top"))).toBe(true));
  });

  test("search: no results state with the query and an ask action", async () => {
    stub((url) => ({ status: 200, body: url.includes("q=hostel") ? list([]) : list() }));
    render(feed());
    await screen.findByRole("link", { name: "Best canteen near UBIT?" });
    fireEvent.change(screen.getByLabelText("Search titles and tags"), { target: { value: "hostel" } });
    expect(await screen.findByRole("heading", { name: 'No posts match "hostel"' })).toBeTruthy();
    expect(screen.getByText("Try another word, or ask it yourself. Someone has probably wondered the same.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ask on the general wall" }).getAttribute("href")).toBe("/posts/new?wall=general");
  });

  test("an older search answer never replaces a newer one", async () => {
    let releaseOld: () => void = () => {};
    const oldGate = new Promise<void>((r) => (releaseOld = r));
    stub(async (url) => {
      if (url.endsWith("q=ho")) {
        await oldGate;
        return { status: 200, body: list([summary({ id: "old", title: "Old answer" })]) };
      }
      if (url.includes("q=hostel")) return { status: 200, body: list([summary({ id: "new", title: "Hostel rooms" })]) };
      return { status: 200, body: list() };
    });
    render(feed());
    await screen.findByRole("link", { name: "Best canteen near UBIT?" });
    const box = screen.getByLabelText("Search titles and tags");
    fireEvent.change(box, { target: { value: "ho" } });
    await new Promise((r) => setTimeout(r, 400));
    fireEvent.change(box, { target: { value: "hostel" } });
    await waitFor(() => expect(linkTexts()).toContain("Hostel rooms"));
    await act(async () => releaseOld());
    await new Promise((r) => setTimeout(r, 50));
    expect(linkTexts()).not.toContain("Old answer");
  });

  test("empty wall shows the wall's own empty state", async () => {
    stub(() => ({ status: 200, body: list([]) }));
    render(feed());
    expect(await screen.findByText("Nothing here")).toBeTruthy();
  });

  test("error: notice with Try again that reloads", async () => {
    let fail = true;
    stub(() => (fail ? { status: 500 } : { status: 200, body: list() }));
    render(feed());
    expect(await screen.findByRole("heading", { name: "We couldn't load the wall." })).toBeTruthy();
    expect(screen.getByText("Check your connection and try again. Your draft posts are safe.")).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Best canteen near UBIT?" })).toBeTruthy();
  });

  test("a failed reload with posts on screen says so and offers Try again (review I-1)", async () => {
    stub((url) => (url.includes("q=fees") ? { status: 500 } : { status: 200, body: list() }));
    render(feed());
    await screen.findByRole("link", { name: "Best canteen near UBIT?" });
    fireEvent.change(screen.getByLabelText("Search titles and tags"), { target: { value: "fees" } });
    expect(await screen.findByText("We couldn't load the wall.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  test("403 NO_ACCESS calls onNoAccess and shows no posts (AC4)", async () => {
    stub(() => ({ status: 403, body: { error: { code: "NO_ACCESS", message: "You don't have access." } } }));
    const onNoAccess = vi.fn();
    render(feed({ onNoAccess }));
    await waitFor(() => expect(onNoAccess).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: "Best canteen near UBIT?" })).toBeNull();
  });

  test("Show more appends the next page", async () => {
    stub((url) =>
      url.includes("cursor=c1")
        ? { status: 200, body: list([summary({ id: "p2", title: "Second page post" })]) }
        : { status: 200, body: list([summary()], "c1") },
    );
    render(feed());
    await screen.findByRole("link", { name: "Best canteen near UBIT?" });
    expect(screen.queryByText("You've reached the first post on this wall.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show more posts" }));
    expect(await screen.findByRole("link", { name: "Second page post" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Best canteen near UBIT?" })).toBeTruthy();
  });
});
