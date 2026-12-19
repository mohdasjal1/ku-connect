import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SessionProvider, type Me } from "@/features/shell/session";
import type { PostWithReplies, Reply } from "../types";
import { PostDetail } from "./PostDetail";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/posts/p1" }));

beforeEach(() => push.mockReset());
afterEach(() => vi.unstubAllGlobals());

const CS = "11111111-1111-4111-8111-111111111111";
const HIRA: Me = { id: "hira", name: "Hira Khan", role: "STUDENT", department: { id: CS, shortName: "UBIT" }, batch: { id: "b", label: "BSCS 2027" } };
const SARA: Me = { ...HIRA, id: "sara", name: "Sara Iqbal" };
const ADMIN: Me = { id: "ad", name: "Admin", role: "ADMIN", department: null, batch: null };

const person = (id: string, name: string, points: number) => ({ id, name, department: { id: CS, shortName: "UBIT" }, batch: { id: "b", label: "BSCS 2027" }, points });
const reply = (id: string, author: ReturnType<typeof person>, extra: Partial<Reply> = {}): Reply => ({
  id,
  body: `Body of ${id}`,
  author,
  voteCount: 1,
  viewerVoted: false,
  isOwn: false,
  isAccepted: false,
  reportedByViewer: false,
  parentReplyId: null,
  children: [],
  createdAt: "2026-12-19T08:00:00Z",
  ...extra,
});

/** Viewed by Hira (the asker) unless overridden. */
const post = (extra: Partial<PostWithReplies> = {}): PostWithReplies => ({
  id: "p1",
  title: "Which office handles ID cards?",
  body: "I've paid my fees but have no student card yet.",
  tags: ["id-card", "admin"],
  isQuestion: true,
  answered: false,
  author: person("hira", "Hira Khan", 6),
  voteCount: 12,
  viewerVoted: false,
  isOwn: true,
  replyCount: 3,
  createdAt: "2026-12-18T08:00:00Z",
  reportedByViewer: false,
  wall: { scope: "department", id: CS, name: "Computer Science (UBIT)" },
  acceptedReplyId: null,
  updatedAt: "2026-12-18T08:00:00Z",
  replies: [
    reply("k1", person("kashif", "Kashif Mehmood", 212), {
      voteCount: 12,
      children: [reply("h1", person("hira", "Hira Khan", 6), { isOwn: true, parentReplyId: "k1", body: "Thank you! Are they open on Saturdays?" })],
    }),
    reply("s1", person("sara", "Sara Iqbal", 40), { voteCount: 3 }),
  ],
  ...extra,
});

type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown } | undefined;
function stub(handler: Handler) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const r = (url.includes("unread-count") ? { status: 200, body: { pendingRequests: 0 } } : handler(url, init)) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
const calls = (fn: ReturnType<typeof stub>, method: string, path: string) =>
  fn.mock.calls.filter(([u, i]) => String(u) === path && (i?.method ?? "GET") === method).map(([, i]) => (i?.body ? JSON.parse(String(i.body)) : null));

const as = (me: Me, ui: React.ReactNode) => render(<SessionProvider initial={{ status: "signed-in", me }}>{ui}</SessionProvider>);
const replyCard = (text: string) => screen.getByText(text).closest("article") as HTMLElement;

describe("S08 post detail", () => {
  test("post, back link to its wall, replies with the nested level", async () => {
    stub(() => ({ status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Which office handles ID cards?" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Computer Science wall" }).getAttribute("href")).toBe(`/walls/department/${CS}`);
    expect(screen.getByRole("heading", { name: "3 replies" })).toBeTruthy();
    expect(screen.getByText("Thank you! Are they open on Saturdays?")).toBeTruthy();
    expect(screen.getByText("Points: an accepted answer gives its author 10 points, and each upvote 2.")).toBeTruthy();
  });

  test("asker on a question: Accept answer on others' top-level replies only (AC8, D-220)", async () => {
    stub(() => ({ status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    expect(within(replyCard("Body of k1")).getAllByRole("button", { name: "Accept answer" })).toHaveLength(1);
    expect(within(replyCard("Body of s1")).getByRole("button", { name: "Accept answer" })).toBeTruthy();
    expect(within(replyCard("Thank you! Are they open on Saturdays?")).queryByRole("button", { name: "Accept answer" })).toBeNull();
  });

  test("not the asker, or not a question: no Accept answer", async () => {
    stub(() => ({ status: 200, body: post({ isOwn: false }) }));
    const { unmount } = as(SARA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Accept answer" })).toBeNull();
    unmount();
    stub(() => ({ status: 200, body: post({ isQuestion: false }) }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Accept answer" })).toBeNull();
  });

  test("accepting sends the reply id and reloads; the accepted reply leads with its band", async () => {
    let accepted = false;
    const fn = stub((url, init) => {
      if (url === "/api/posts/p1/accepted-reply") {
        accepted = true;
        return { status: 200, body: {} };
      }
      if (url === "/api/posts/p1" && (init?.method ?? "GET") === "GET") {
        const p = post();
        if (!accepted) return { status: 200, body: p };
        return { status: 200, body: { ...p, answered: true, acceptedReplyId: "s1", replies: p.replies.map((r) => ({ ...r, isAccepted: r.id === "s1" })) } };
      }
      return undefined;
    });
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(within(replyCard("Body of s1")).getByRole("button", { name: "Accept answer" }));
    await screen.findByText("Accepted answer");
    expect(calls(fn, "PUT", "/api/posts/p1/accepted-reply")).toEqual([{ replyId: "s1" }]);
    const items = screen.getAllByRole("article").map((a) => a.textContent ?? "");
    expect(items.findIndex((t) => t.includes("Body of s1"))).toBeLessThan(items.findIndex((t) => t.includes("Body of k1")));
    expect(within(replyCard("Body of s1")).getByRole("button", { name: "Change accepted" })).toBeTruthy();
  });

  test("own post menu: Edit post, Delete disabled with its reason once answered (BR-012)", async () => {
    stub(() => ({ status: 200, body: post({ answered: true, acceptedReplyId: "k1" }) }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Edit post/ }));
    expect(push).toHaveBeenCalledWith("/posts/p1/edit");
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    const del = screen.getByRole("menuitem", { name: /Delete/ });
    expect(del.getAttribute("aria-disabled")).toBe("true");
    expect(del.textContent).toContain("Has accepted answer");
  });

  test("deleting an own post asks first, then goes back to the wall", async () => {
    const fn = stub((url, init) => (init?.method === "DELETE" ? { status: 204 } : { status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Delete/ }));
    expect(screen.getByRole("heading", { name: "Delete this post?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete post" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/walls/department/${CS}`));
    expect(calls(fn, "DELETE", "/api/posts/p1")).toHaveLength(1);
  });

  test("someone else's post: Report once, with the toast (FR-025, BR-014)", async () => {
    const fn = stub((url) => (url === "/api/reports" ? { status: 201, body: {} } : { status: 200, body: post({ isOwn: false }) }));
    as(SARA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Report/ }));
    expect(await screen.findByText("Reported. The admin will take a look.")).toBeTruthy();
    expect(calls(fn, "POST", "/api/reports")).toEqual([{ targetType: "post", targetId: "p1" }]);
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    expect(screen.getByRole("menuitem", { name: /Reported/ }).getAttribute("aria-disabled")).toBe("true");
  });

  test("replying: bottom composer posts a top-level reply and clears", async () => {
    const fn = stub((url, init) => (init?.method === "POST" ? { status: 201, body: {} } : { status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    const box = screen.getByLabelText("Your reply");
    fireEvent.change(box, { target: { value: "Try the admin block." } });
    expect(screen.getByText("20 / 1,000")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(""));
    expect(calls(fn, "POST", "/api/posts/p1/replies")).toEqual([{ body: "Try the admin block." }]);
  });

  test("reply saved but the reload fails: says so instead of losing it (review)", async () => {
    let gets = 0;
    stub((url, init) => {
      if (init?.method === "POST") return { status: 201, body: {} };
      gets += 1;
      return gets === 1 ? { status: 200, body: post() } : { status: 500 };
    });
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText("Your reply"), { target: { value: "Try the admin block." } });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));
    expect(await screen.findByText("Reply posted. Reload the page to see it.")).toBeTruthy();
  });

  test("Reply on a nested reply answers its parent: two levels only (AC6)", async () => {
    const fn = stub((url, init) => (init?.method === "POST" ? { status: 201, body: {} } : { status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(within(replyCard("Thank you! Are they open on Saturdays?")).getByRole("button", { name: "Reply" }));
    const inline = screen.getByLabelText("Reply to Hira Khan");
    fireEvent.change(inline, { target: { value: "Yes, till 1 pm." } });
    fireEvent.click(screen.getByRole("button", { name: "Post reply to Hira Khan" }));
    await waitFor(() => expect(calls(fn, "POST", "/api/posts/p1/replies")).toEqual([{ body: "Yes, till 1 pm.", parentReplyId: "k1" }]));
  });

  test("empty reply shows the field error and sends nothing", async () => {
    const fn = stub(() => ({ status: 200, body: post() }));
    as(HIRA, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));
    expect(screen.getByText("Write a reply.")).toBeTruthy();
    expect(calls(fn, "POST", "/api/posts/p1/replies")).toHaveLength(0);
  });

  test("removed post (404): This post was removed", async () => {
    stub(() => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "Post not found." } } }));
    as(HIRA, <PostDetail postId="p1" />);
    expect(await screen.findByRole("heading", { name: "This post was removed" })).toBeTruthy();
    expect(screen.getByText("The author deleted it, or the admin removed it.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to the wall" }).getAttribute("href")).toBe("/walls");
  });

  test("another department's post (403): no access, nothing of the post", async () => {
    stub(() => ({ status: 403, body: { error: { code: "NO_ACCESS", message: "No." } } }));
    as(HIRA, <PostDetail postId="p1" />);
    expect(await screen.findByRole("heading", { name: "You don't have access" })).toBeTruthy();
  });

  test("admin reads without composer, votes, accept or menus (D-219)", async () => {
    stub(() => ({ status: 200, body: post({ isOwn: false }) }));
    as(ADMIN, <PostDetail postId="p1" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByLabelText("Your reply")).toBeNull();
    expect(screen.queryByRole("button", { name: "Upvote" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Post options" })).toBeNull();
  });
});
