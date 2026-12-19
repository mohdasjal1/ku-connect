import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DemoAccounts } from "./DemoAccounts";
import { LoginForm } from "./LoginForm";

afterEach(() => vi.unstubAllGlobals());

type Reply = { status: number; body?: unknown };
function mockFetch(...replies: Reply[]) {
  const fn = vi.fn(async () => {
    const r = replies.shift() ?? { status: 500 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const student = { id: "u1", name: "Hira Khan", role: "STUDENT" };

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm (S02)", () => {
  test("default state: title, fields, forgot link, sign-up link", () => {
    render(<LoginForm navigate={vi.fn()} />);
    expect(screen.getByRole("heading", { level: 1, name: "Welcome back" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Forgot password?" }).getAttribute("href")).toBe("/forgot-password");
    expect(screen.getByRole("link", { name: "Sign up with your fee voucher" }).getAttribute("href")).toBe("/signup");
  });

  test("empty submit shows field errors and does not call the API", async () => {
    const fetchFn = mockFetch();
    render(<LoginForm navigate={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter your email.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  test("wrong password → generic notice, stays on the page", async () => {
    mockFetch({ status: 401, body: { error: { code: "INVALID_CREDENTIALS", message: "x" } } });
    const navigate = vi.fn();
    render(<LoginForm navigate={navigate} />);
    fill("hira.khan@example.com", "nope");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("That email and password don't match.");
    expect(alert.textContent).toContain("Check for typos, or reset your password.");
    expect(navigate).not.toHaveBeenCalled();
  });

  test("banned account → suspended notice (AC22)", async () => {
    mockFetch({ status: 403, body: { error: { code: "BANNED", message: "This account has been suspended." } } });
    render(<LoginForm navigate={vi.fn()} />);
    fill("x@example.com", "whatever1");
    expect((await screen.findByRole("alert")).textContent).toContain("This account has been suspended.");
  });

  test("/login?banned=1 (banned while signed in) shows the suspended notice straight away (AC22)", async () => {
    window.history.replaceState(null, "", "/login?banned=1");
    try {
      render(<LoginForm navigate={vi.fn()} />);
      expect((await screen.findByRole("alert")).textContent).toContain("This account has been suspended.");
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  test("signing in: button shows 'Logging in…' and is disabled, then goes home", async () => {
    let release!: (r: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (release = r))));
    const navigate = vi.fn();
    render(<LoginForm navigate={navigate} />);
    fill("hira.khan@example.com", "right-password");
    const busy = await screen.findByRole("button", { name: "Logging in…" });
    expect(busy).toHaveProperty("disabled", true);
    release(new Response(JSON.stringify({ user: student }), { status: 200 }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/home"));
  });

  test("goes to a safe ?next= path, and the admin to /admin/users", async () => {
    mockFetch({ status: 200, body: { user: student } }, { status: 200, body: { user: { ...student, role: "ADMIN" } } });
    const navigate = vi.fn();
    const { unmount } = render(<LoginForm navigate={navigate} next="/walls" />);
    fill("a@b.co", "p");
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/walls"));
    unmount();
    render(<LoginForm navigate={navigate} next="https://evil.example" />);
    fill("a@b.co", "p");
    await waitFor(() => expect(navigate).toHaveBeenLastCalledWith("/admin/users"));
  });

  test("without a next prop, ?next= is read from the address bar at submit time", async () => {
    mockFetch({ status: 200, body: { user: student } });
    window.history.pushState({}, "", "/login?next=%2Fmessages");
    const navigate = vi.fn();
    render(<LoginForm navigate={navigate} />);
    fill("a@b.co", "p");
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/messages"));
    window.history.pushState({}, "", "/");
  });

  test("network failure → error notice with the reason", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("offline"))));
    render(<LoginForm navigate={vi.fn()} />);
    fill("a@b.co", "p");
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't reach KU Connect");
  });
});

const items = [
  { id: "hira", name: "Hira Khan", department: "UBIT", batch: "BSCS 2027", tag: "fresher" },
  { id: "admin", name: "Admin", department: null, batch: null, tag: "admin" },
];

describe("DemoAccounts (S02 evaluator panel)", () => {
  test("loading shows a skeleton, then the accounts with name · department · batch · tag", async () => {
    mockFetch({ status: 200, body: { items } });
    render(<DemoAccounts navigate={vi.fn()} />);
    expect(screen.getByRole("status", { name: "Loading demo accounts" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: /Sign in as Hira Khan/ })).toBeTruthy();
    expect(screen.getByText("UBIT · BSCS 2027 · fresher")).toBeTruthy();
    expect(screen.getByText("Manages users, reports and the fresher guide")).toBeTruthy();
    expect(screen.getByText("For evaluators")).toBeTruthy();
  });

  test("hidden completely when demo login is off (404)", async () => {
    mockFetch({ status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } });
    const { container } = render(<DemoAccounts navigate={vi.fn()} />);
    await waitFor(() => expect(container.textContent).toBe(""));
  });

  test("hidden when the list is empty", async () => {
    mockFetch({ status: 200, body: { items: [] } });
    const { container } = render(<DemoAccounts navigate={vi.fn()} />);
    await waitFor(() => expect(container.textContent).toBe(""));
  });

  test("error shows a notice with Try again, which reloads", async () => {
    const fetchFn = mockFetch({ status: 500 }, { status: 200, body: { items } });
    render(<DemoAccounts navigate={vi.fn()} />);
    expect((await screen.findByRole("alert")).textContent).toContain("Demo accounts didn't load.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: /Sign in as Hira Khan/ })).toBeTruthy();
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  test("one click signs in and goes to the role's home (AC3)", async () => {
    const fetchFn = mockFetch({ status: 200, body: { items } }, { status: 200, body: { user: { role: "ADMIN" } } });
    const navigate = vi.fn();
    render(<DemoAccounts navigate={navigate} />);
    fireEvent.click(await screen.findByRole("button", { name: /Sign in as Admin/ }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/admin/users"));
    expect((fetchFn.mock.calls as unknown as [string][])[1][0]).toBe("/api/auth/demo-login");
  });

  test("a failed demo sign-in shows why and re-enables the buttons", async () => {
    mockFetch({ status: 200, body: { items } }, { status: 404, body: { error: { code: "NOT_FOUND", message: "That demo account is not available." } } });
    render(<DemoAccounts navigate={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: /Sign in as Hira Khan/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("That demo account is not available.");
    expect(screen.getByRole("button", { name: /Sign in as Hira Khan/ })).toHaveProperty("disabled", false);
  });
});
