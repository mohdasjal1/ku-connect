import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { PostSummary } from "../types";
import { PostCard } from "./PostCard";
import { VoteButton } from "./VoteButton";

afterEach(() => vi.unstubAllGlobals());

export const summary = (extra: Partial<PostSummary> = {}): PostSummary => ({
  id: "p1",
  title: "Best canteen near UBIT?",
  bodyPreview: "Mostly want something cheap between 11 and 1.",
  tags: ["food"],
  isQuestion: true,
  answered: false,
  author: { id: "u2", name: "Rabia Naqvi", department: { id: "d", shortName: "Pharmacy" }, batch: { id: "b", label: "PharmD 2027" }, points: 4 },
  voteCount: 11,
  viewerVoted: false,
  isOwn: false,
  replyCount: 9,
  createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
  reportedByViewer: false,
  ...extra,
});

function stubFetch(status: number, body?: unknown) {
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => (release = r));
  const fn = vi.fn(async () => {
    await gate;
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fn);
  return { fn, release };
}

describe("PostCard (S06, S10)", () => {
  test("shows labels, title, author with points and department, tags, replies, link to the post", () => {
    const { container } = render(<PostCard post={summary()} canVote withDepartment onError={() => {}} />);
    expect(screen.getByRole("link", { name: "Best canteen near UBIT?" }).getAttribute("href")).toBe("/posts/p1");
    expect(screen.getByText("Question")).toBeTruthy();
    expect(screen.queryByText("Answered")).toBeNull();
    expect(screen.getByText("Rabia Naqvi")).toBeTruthy();
    expect(screen.getByText("4 pts")).toBeTruthy();
    expect(container.querySelector(".kc-post-author .kc-meta")?.textContent).toBe("Pharmacy · PharmD 2027 · 40m");
    expect(screen.getByText("food")).toBeTruthy();
    expect(screen.getByLabelText("9 replies")).toBeTruthy();
  });

  test("answered questions show the Answered label", () => {
    render(<PostCard post={summary({ answered: true })} canVote withDepartment onError={() => {}} />);
    expect(screen.getByText("Answered")).toBeTruthy();
  });

  test("own post: count only, no vote button (BR-010, AC7, Q-03)", () => {
    render(<PostCard post={summary({ isOwn: true })} canVote withDepartment onError={() => {}} />);
    expect(screen.queryByRole("button", { name: /upvote/i })).toBeNull();
    expect(screen.getByText("11")).toBeTruthy();
  });

  test("admin (read-only): no vote button", () => {
    render(<PostCard post={summary()} canVote={false} withDepartment onError={() => {}} />);
    expect(screen.queryByRole("button", { name: /upvote/i })).toBeNull();
  });

  test("search matches are highlighted", () => {
    const { container } = render(<PostCard post={summary()} q="canteen" canVote withDepartment onError={() => {}} />);
    expect(container.querySelector("mark.kc-hit")?.textContent).toBe("canteen");
  });
});

describe("VoteButton optimistic toggle", () => {
  test("flips at once, then keeps the server's count", async () => {
    const { fn, release } = stubFetch(200, { voted: true, count: 13 });
    render(<VoteButton type="post" id="p1" voted={false} count={11} own={false} canVote onError={() => {}} />);
    const btn = screen.getByRole("button", { name: "Upvote" });
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("12")).toBeTruthy();
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/votes");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({ targetType: "post", targetId: "p1" });
    await act(async () => release());
    await waitFor(() => expect(screen.getByText("13")).toBeTruthy());
  });

  test("rolls back and reports when the vote fails", async () => {
    const { release } = stubFetch(422, { error: { code: "OWN_CONTENT", message: "You can't upvote your own post." } });
    const onError = vi.fn();
    render(<VoteButton type="reply" id="r1" voted count={3} own={false} canVote onError={onError} />);
    const btn = screen.getByRole("button", { name: "Upvote" });
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("2")).toBeTruthy();
    await act(async () => release());
    await waitFor(() => expect(btn.getAttribute("aria-pressed")).toBe("true"));
    expect(screen.getByText("3")).toBeTruthy();
    expect(onError).toHaveBeenCalledWith("Your vote didn't count. Try again.");
  });

  test("ignores clicks while a vote is on its way", () => {
    const { fn } = stubFetch(200, { voted: true, count: 1 });
    render(<VoteButton type="post" id="p1" voted={false} count={0} own={false} canVote onError={() => {}} />);
    const btn = screen.getByRole("button", { name: "Upvote" });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
