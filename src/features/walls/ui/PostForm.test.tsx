import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SessionProvider, type Me } from "@/features/shell/session";
import { PostForm } from "./PostForm";

const push = vi.fn();
const back = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, back }), usePathname: () => "/posts/new" }));

beforeEach(() => {
  push.mockReset();
  back.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

const CS = "11111111-1111-4111-8111-111111111111";
const BATCH = "33333333-3333-4333-8333-333333333333";
const POST_ID = "44444444-4444-4444-8444-444444444444";
const HIRA: Me = { id: "hira", name: "Hira Khan", role: "STUDENT", department: { id: CS, shortName: "UBIT" }, batch: { id: BATCH, label: "BSCS 2027" } };
const STRUCTURE = { faculties: [{ id: "f", name: "Science", departments: [{ id: CS, name: "Computer Science (UBIT)", shortName: "UBIT", programs: [] }] }], intakeYears: [2027] };

type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown } | undefined | Promise<{ status: number; body?: unknown } | undefined>;
function stub(handler: Handler = () => undefined) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const r = (url === "/api/structure" ? { status: 200, body: STRUCTURE } : url.includes("unread-count") ? { status: 200, body: { pendingRequests: 0 } } : await handler(url, init)) ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
const sent = (fn: ReturnType<typeof stub>, method: string, path: string) =>
  fn.mock.calls.filter(([u, i]) => String(u) === path && i?.method === method).map(([, i]) => JSON.parse(String(i?.body)));

const renderForm = (ui: React.ReactNode) => render(<SessionProvider initial={{ status: "signed-in", me: HIRA }}>{ui}</SessionProvider>);

describe("S09 new post", () => {
  test("Post on: the three walls with their lines; the preset wall is chosen", async () => {
    stub();
    renderForm(<PostForm mode="new" initialWall="department" />);
    expect(screen.getByRole("heading", { level: 1, name: "New post" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /My batch\s*BSCS 2027 only/ })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /Every KU student/ })).toBeTruthy();
    const dept = await screen.findByRole("radio", { name: /Computer Science\s*Your department only/ });
    expect((dept as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("button", { name: "Post to Computer Science" })).toBeTruthy();
  });

  test("missing title: inline error, focus on the title, nothing sent", async () => {
    const fn = stub();
    renderForm(<PostForm mode="new" initialWall="general" />);
    fireEvent.change(screen.getByLabelText("Details"), { target: { value: "Some details" } });
    fireEvent.click(screen.getByRole("button", { name: "Post to General" }));
    expect(screen.getByText("Add a title. Every post needs one.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Title"));
    expect(screen.getByLabelText("Title").getAttribute("aria-invalid")).toBe("true");
    expect(sent(fn, "POST", "/api/posts")).toHaveLength(0);
  });

  test("counters show length against the limits", () => {
    stub();
    renderForm(<PostForm mode="new" initialWall="general" />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Which office handles ID cards?" } });
    expect(screen.getByText("30 / 150")).toBeTruthy();
    expect(screen.getByText("0 / 2,000")).toBeTruthy();
  });

  test("tags: normalised chips, up to 3, removable", () => {
    stub();
    renderForm(<PostForm mode="new" initialWall="general" />);
    const input = screen.getByLabelText(/Tags/);
    for (const t of ["#ID-Card", "admin", "admin", "fees"]) {
      fireEvent.change(input, { target: { value: t } });
      fireEvent.keyDown(input, { key: "Enter" });
    }
    expect(screen.getByRole("button", { name: "Remove tag id-card" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Remove tag/ })).toHaveLength(3);
    expect(screen.queryByLabelText(/Tags/, { selector: "input" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remove tag admin" }));
    expect(screen.getAllByRole("button", { name: /^Remove tag/ })).toHaveLength(2);
    expect(screen.getByLabelText(/Tags/, { selector: "input" })).toBeTruthy();
  });

  test("posting: busy label, sends the wall and fields, opens the new post (AC5)", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    const fn = stub(async (url) => {
      if (url !== "/api/posts") return undefined;
      await gate;
      return { status: 201, body: { id: POST_ID } };
    });
    renderForm(<PostForm mode="new" initialWall="department" />);
    await screen.findByRole("button", { name: "Post to Computer Science" });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: " Which office handles ID cards? " } });
    fireEvent.change(screen.getByLabelText("Details"), { target: { value: "No student card yet." } });
    const tags = screen.getByLabelText(/Tags/);
    fireEvent.change(tags, { target: { value: "id-card" } });
    fireEvent.click(screen.getByRole("switch", { name: /This is a question/ }));
    fireEvent.click(screen.getByRole("button", { name: "Post to Computer Science" }));
    expect(screen.getByRole("button", { name: "Posting…" }).hasAttribute("disabled")).toBe(true);
    await act(async () => release());
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/posts/${POST_ID}`));
    expect(sent(fn, "POST", "/api/posts")).toEqual([
      { scope: "department", scopeId: CS, title: "Which office handles ID cards?", body: "No student card yet.", tags: ["id-card"], isQuestion: true },
    ]);
  });

  test("batch wall sends the batch id; server field errors show under the field", async () => {
    const fn = stub((url) =>
      url === "/api/posts" ? { status: 400, body: { error: { code: "VALIDATION", message: "Check the form.", fields: { body: "Use 2,000 characters or fewer." } } } } : undefined,
    );
    renderForm(<PostForm mode="new" initialWall="batch" />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Hi all" } });
    fireEvent.change(screen.getByLabelText("Details"), { target: { value: "From Gulshan." } });
    fireEvent.click(screen.getByRole("button", { name: "Post to My batch" }));
    expect(await screen.findByText("Use 2,000 characters or fewer.")).toBeTruthy();
    expect(sent(fn, "POST", "/api/posts")[0]).toMatchObject({ scope: "batch", scopeId: BATCH });
  });

  test("no posting until the session says which walls are yours (review: wrong wall)", () => {
    stub();
    render(
      <SessionProvider initial={{ status: "loading", me: null }}>
        <PostForm mode="new" initialWall="batch" />
      </SessionProvider>,
    );
    const submit = screen.getByRole("button", { name: /^Post to/ });
    expect(submit.hasAttribute("disabled")).toBe(true);
  });

  test("Cancel goes back", () => {
    stub();
    renderForm(<PostForm mode="new" initialWall="general" />);
    fireEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
    expect(back).toHaveBeenCalled();
  });
});

describe("S09 edit post (Q-06e)", () => {
  const POST = {
    id: POST_ID,
    title: "Old title",
    body: "Body",
    tags: ["laptop"],
    isQuestion: true,
    isOwn: true,
    acceptedReplyId: null,
    wall: { scope: "department", id: CS, name: "Computer Science (UBIT)" },
  };

  test("wall locked, Save changes sends only what changed", async () => {
    const fn = stub((url, init) => (url === `/api/posts/${POST_ID}` ? (init?.method === "PATCH" ? { status: 200, body: POST } : { status: 200, body: { ...POST, replies: [] } }) : undefined));
    renderForm(<PostForm mode="edit" postId={POST_ID} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Edit post" })).toBeTruthy();
    expect(await screen.findByDisplayValue("Old title")).toBeTruthy();
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios).toHaveLength(1);
    expect(radios[0].disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New title" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/posts/${POST_ID}`));
    expect(sent(fn, "PATCH", `/api/posts/${POST_ID}`)).toEqual([{ title: "New title" }]);
  });

  test("saving with no changes just goes back to the post", async () => {
    const fn = stub((url) => (url === `/api/posts/${POST_ID}` ? { status: 200, body: { ...POST, replies: [] } } : undefined));
    renderForm(<PostForm mode="edit" postId={POST_ID} />);
    await screen.findByDisplayValue("Old title");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/posts/${POST_ID}`));
    expect(sent(fn, "PATCH", `/api/posts/${POST_ID}`)).toHaveLength(0);
  });

  test("someone else's post cannot be edited", async () => {
    stub((url) => (url === `/api/posts/${POST_ID}` ? { status: 200, body: { ...POST, isOwn: false, replies: [] } } : undefined));
    renderForm(<PostForm mode="edit" postId={POST_ID} />);
    expect(await screen.findByRole("heading", { name: "You can only edit your own posts" })).toBeTruthy();
    expect(screen.queryByLabelText("Title")).toBeNull();
  });
});
