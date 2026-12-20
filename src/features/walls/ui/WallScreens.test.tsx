import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SessionProvider, type Me } from "@/features/shell/session";
import type { WallListResponse } from "../types";
import { BatchWall } from "./BatchWall";
import { summary } from "./fixtures.test-utils";
import { WallsScreen } from "./WallsScreen";

afterEach(() => vi.unstubAllGlobals());

const CS = "11111111-1111-4111-8111-111111111111";
const PHARM = "22222222-2222-4222-8222-222222222222";
const BATCH = "33333333-3333-4333-8333-333333333333";
const STUDENT: Me = { id: "me", name: "Hira Khan", role: "STUDENT", department: { id: CS, shortName: "UBIT" }, batch: { id: BATCH, label: "BSCS 2027" } };
const ADMIN: Me = { id: "ad", name: "Admin", role: "ADMIN", department: null, batch: null };
const STRUCTURE = { faculties: [{ id: "f", name: "Science", departments: [{ id: CS, name: "Computer Science (UBIT)", shortName: "UBIT", programs: [] }] }], intakeYears: [2027] };

const BATCH_WALL: WallListResponse = {
  wall: { scope: "BATCH", id: BATCH, name: "BSCS 2027", memberCount: 43, department: { id: CS, name: "Computer Science (UBIT)", shortName: "UBIT" }, program: { name: "BS Computer Science" } },
  items: [summary()],
  nextCursor: null,
};

function stub(handler: (url: string) => { status: number; body?: unknown } | undefined) {
  const fn = vi.fn(async (url: string) => {
    const r = (url === "/api/structure" ? { status: 200, body: STRUCTURE } : url.includes("unread-count") ? { status: 200, body: { pendingRequests: 0 } } : handler(url)) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const as = (me: Me, ui: React.ReactNode) => render(<SessionProvider initial={{ status: "signed-in", me }}>{ui}</SessionProvider>);

describe("S06 batch wall", () => {
  test("header from the wall, New post presets the batch wall, feed without department", async () => {
    const fn = stub(() => ({ status: 200, body: BATCH_WALL }));
    const { container } = as(STUDENT, <BatchWall />);
    expect(await screen.findByRole("heading", { level: 1, name: /UBIT · BSCS/ })).toBeTruthy();
    expect(screen.getByText("Computer Science · BS Computer Science · 43 members")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Batchmates · 43" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "New post" })[0].getAttribute("href")).toBe("/posts/new?wall=batch");
    expect(String(fn.mock.calls.find(([u]) => String(u).startsWith("/api/walls"))?.[0])).toContain(`/api/walls/batch/${BATCH}/posts?`);
    await waitFor(() => expect(container.querySelector(".kc-post-author .kc-meta")?.textContent).toMatch(/^PharmD 2027 · /));
  });

  test("empty wall: Day zero prompt", async () => {
    stub(() => ({ status: 200, body: { ...BATCH_WALL, items: [] } }));
    as(STUDENT, <BatchWall />);
    expect(await screen.findByRole("heading", { name: "Who's joining? Say hi." })).toBeTruthy();
    expect(screen.getByText("Day zero")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Write the first post" }).getAttribute("href")).toBe("/posts/new?wall=batch");
  });
});

describe("S10 walls", () => {
  test("General: scope line, tabs with the department's name, New post on general", async () => {
    stub(() => ({ status: 200, body: { ...BATCH_WALL, wall: { scope: "GENERAL", id: null, name: "General", memberCount: null, department: null, program: null } } }));
    as(STUDENT, <WallsScreen departmentId={null} />);
    expect(screen.getByRole("heading", { level: 1, name: "Walls" })).toBeTruthy();
    expect(screen.getByText("Open to every KU student.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "General" }).getAttribute("aria-current")).toBe("page");
    expect((await screen.findByRole("link", { name: "Computer Science" })).getAttribute("href")).toBe(`/walls/department/${CS}`);
    expect(screen.getAllByRole("link", { name: "New post" })[0].getAttribute("href")).toBe("/posts/new?wall=general");
  });

  test("own department: scope line names it, New post presets the department", async () => {
    const fn = stub(() => ({ status: 200, body: { ...BATCH_WALL, wall: { ...BATCH_WALL.wall, scope: "DEPARTMENT", id: CS, name: "Computer Science (UBIT)", program: null } } }));
    as(STUDENT, <WallsScreen departmentId={CS} />);
    expect(await screen.findByText("Only Computer Science students can see this wall.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Computer Science" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByRole("link", { name: "New post" })[0].getAttribute("href")).toBe("/posts/new?wall=department");
    expect(fn.mock.calls.some(([u]) => String(u).startsWith(`/api/walls/department/${CS}/posts?`))).toBe(true);
  });

  test("another department's wall: You don't have access, nothing else (AC4)", async () => {
    stub(() => ({ status: 403, body: { error: { code: "NO_ACCESS", message: "No." } } }));
    as(STUDENT, <WallsScreen departmentId={PHARM} />);
    expect(await screen.findByRole("heading", { name: "You don't have access" })).toBeTruthy();
    expect(screen.getByText("This wall is only for students of that department.")).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Sort posts" })).toBeNull();
    expect(screen.queryByRole("link", { name: "New post" })).toBeNull();
  });

  test("admin reads General without New post or votes (D-219)", async () => {
    stub(() => ({ status: 200, body: { ...BATCH_WALL, wall: { scope: "GENERAL", id: null, name: "General", memberCount: null, department: null, program: null } } }));
    as(ADMIN, <WallsScreen departmentId={null} />);
    expect(await screen.findByRole("link", { name: "Best canteen near UBIT?" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "New post" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Upvote" })).toBeNull();
  });
});
