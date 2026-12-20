import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SessionProvider } from "@/features/shell/session";
import type { SelfProfile } from "../types";
import { Profile } from "./Profile";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@/features/auth/ui/navigate", () => ({ hardNavigate: navigate }));

const UBIT = "11111111-1111-4111-8111-111111111111";
const SE = "22222222-2222-4222-8222-222222222222";
const BSCS = "33333333-3333-4333-8333-333333333333";
const BSSE = "44444444-4444-4444-8444-444444444444";

const ME: SelfProfile = {
  id: "me",
  name: "Hira Khan",
  email: "hira.khan@gmail.com",
  role: "STUDENT",
  points: 6,
  batchChanged: false,
  createdAt: "2026-12-03T08:00:00.000Z",
  department: { id: UBIT, shortName: "UBIT" },
  departmentName: "Computer Science (UBIT)",
  batch: { id: "b1", label: "BSCS 2027" },
  program: { id: BSCS, name: "BS Computer Science" },
  intakeYear: 2027,
};
const STRUCTURE = {
  faculties: [
    {
      id: "f",
      name: "Science",
      departments: [
        { id: UBIT, name: "Computer Science (UBIT)", shortName: "UBIT", programs: [{ id: BSCS, name: "BS Computer Science", code: "BSCS" }] },
        { id: SE, name: "Software Engineering", shortName: "SE", programs: [{ id: BSSE, name: "BS Software Engineering", code: "BSSE" }] },
      ],
    },
  ],
  intakeYears: [2027, 2026],
};
const HOME = { home: { lat: 24.9, lng: 67.1, label: "Gulshan-e-Iqbal, Block 13" }, departmentId: UBIT };
const BLOCKS = { items: [{ id: "u9", name: "Faraz Ahmed", department: { id: "d", shortName: "Applied Physics" }, batch: { id: "b", label: "BS 2026" } }] };

type Reply = { status: number; body?: unknown };
type Handler = (url: string, init?: RequestInit) => Reply | undefined;
let calls: { url: string; method: string; body: unknown }[] = [];

function routeFetch(over: Handler = () => undefined, base: { me?: SelfProfile; home?: unknown; blocks?: unknown } = {}) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const r =
        over(url, init) ??
        (method !== "GET"
          ? undefined
          : url === "/api/me"
            ? { status: 200, body: base.me ?? ME }
            : url === "/api/trip/saved"
              ? { status: 200, body: base.home ?? HOME }
              : url === "/api/blocks"
                ? { status: 200, body: base.blocks ?? BLOCKS }
                : url === "/api/structure"
                  ? { status: 200, body: STRUCTURE }
                  : url.includes("unread-count")
                    ? { status: 200, body: { pendingRequests: 0 } }
                    : undefined) ?? { status: 500 };
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
    }),
  );
}

const renderProfile = () =>
  render(
    <SessionProvider initial={{ status: "signed-in", me: { id: "me", name: "Hira Khan", role: "STUDENT", department: ME.department, batch: ME.batch } }}>
      <Profile />
    </SessionProvider>,
  );

beforeEach(() => navigate.mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("S17 default", () => {
  test("header, account, program, saved home and blocked people", async () => {
    routeFetch();
    renderProfile();
    expect(await screen.findByRole("heading", { level: 1, name: "Hira Khan" })).toBeTruthy();
    expect(screen.getByText("Computer Science · BSCS 2027 · joined 3 Dec 2026")).toBeTruthy();
    expect(screen.getByText("6")).toBeTruthy();
    expect(screen.getByText("hira.khan@gmail.com")).toBeTruthy();
    expect(screen.getByText("Computer Science (UBIT)")).toBeTruthy();
    expect(screen.getByText("BS Computer Science · 2027")).toBeTruthy();
    expect(screen.getByText("You can change your department, program or intake one time. Your old posts stay on their walls.")).toBeTruthy();
    expect(await screen.findByText("Gulshan-e-Iqbal, Block 13")).toBeTruthy();
    expect(await screen.findByText("Faraz Ahmed")).toBeTruthy();
    expect(screen.getByText("Applied Physics · BS 2026")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete account" })).toBeTruthy();
  });

  test("/api/me fails: notice with Try again, which reloads", async () => {
    let fail = true;
    routeFetch((url, init) => (url === "/api/me" && (init?.method ?? "GET") === "GET" && fail ? { status: 500 } : undefined));
    renderProfile();
    expect(await screen.findByText("Your profile didn't load.")).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Hira Khan" })).toBeTruthy();
  });
});

describe("name", () => {
  test("Edit → Save name sends PATCH and toasts 'Name saved'", async () => {
    routeFetch((url, init) => (url === "/api/me" && init?.method === "PATCH" ? { status: 200, body: { ...ME, name: "Hira K. Khan" } } : undefined));
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Edit name" }));
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    expect(input.value).toBe("Hira Khan");
    fireEvent.change(input, { target: { value: "Hira K. Khan" } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(await screen.findByText("Name saved")).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({ name: "Hira K. Khan" });
    expect(screen.getByRole("heading", { level: 1, name: "Hira K. Khan" })).toBeTruthy();
  });

  test("server refuses: field error, still editing", async () => {
    routeFetch((url, init) =>
      url === "/api/me" && init?.method === "PATCH" ? { status: 400, body: { error: { code: "VALIDATION", message: "Enter your full name.", fields: { name: "Enter your full name." } } } } : undefined,
    );
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Edit name" }));
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(await screen.findByText("Enter your full name.")).toBeTruthy();
    expect(screen.getByLabelText("Name")).toBeTruthy();
  });
});

describe("program (BR-002)", () => {
  test("Change once → pick → Continue → confirm → locked", async () => {
    routeFetch((url, init) =>
      url === "/api/me/program-change" ? { status: 200, body: { ...ME, batchChanged: true, departmentName: "Software Engineering", program: { id: BSSE, name: "BS Software Engineering" }, batch: { id: "b2", label: "BSSE 2027" } } } : (void init, undefined),
    );
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Change once" }));
    fireEvent.change(await screen.findByLabelText("Department"), { target: { value: SE } });
    fireEvent.change(screen.getByLabelText("Program"), { target: { value: BSSE } });
    fireEvent.change(screen.getByLabelText("Intake year"), { target: { value: "2027" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    const dialog = await screen.findByRole("dialog", { name: "Change your program?" });
    expect(within(dialog).getByText("Software Engineering · BSSE 2027")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Change program" }));

    expect(await screen.findByText("You've used your one change. Contact the admin if something is wrong.")).toBeTruthy();
    expect(screen.getByText("Already changed")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Change once" })).toBeNull();
    expect(calls.find((c) => c.url === "/api/me/program-change")?.body).toEqual({ departmentId: SE, programId: BSSE, intakeYear: 2027 });
  });

  test("already changed: locked copy, no Change once", async () => {
    routeFetch(undefined, { me: { ...ME, batchChanged: true } });
    renderProfile();
    expect(await screen.findByText("Already changed")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Change once" })).toBeNull();
  });

  test("422 from the server: error shown in the dialog, section locks", async () => {
    routeFetch((url) =>
      url === "/api/me/program-change" ? { status: 422, body: { error: { code: "PROGRAM_LOCKED", message: "You've used your one change. Contact the admin if something is wrong." } } } : undefined,
    );
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Change once" }));
    fireEvent.change(await screen.findByLabelText("Department"), { target: { value: SE } });
    fireEvent.change(screen.getByLabelText("Program"), { target: { value: BSSE } });
    fireEvent.change(screen.getByLabelText("Intake year"), { target: { value: "2027" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Change program" }));
    expect(await screen.findByText("Already changed")).toBeTruthy();
  });

  test("Continue without a full choice shows a field error", async () => {
    routeFetch();
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Change once" }));
    await screen.findByLabelText("Department");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Choose your department.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("saved home", () => {
  test("Remove deletes it and shows the empty state; Edit goes to the trip planner", async () => {
    routeFetch((url, init) => (url === "/api/trip/saved" && init?.method === "DELETE" ? { status: 204 } : undefined));
    renderProfile();
    expect((await screen.findByRole("link", { name: "Edit saved home" })).getAttribute("href")).toBe("/trip");
    fireEvent.click(screen.getByRole("button", { name: "Remove saved home" }));
    expect(await screen.findByText("No saved home yet. Save one from the trip planner.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan a trip" }).getAttribute("href")).toBe("/trip");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Saved home" }));
  });

  test("load error shows a retry", async () => {
    routeFetch((url) => (url === "/api/trip/saved" ? { status: 500 } : undefined));
    renderProfile();
    expect(await screen.findByText("Your saved home didn't load.")).toBeTruthy();
  });
});

describe("blocked people", () => {
  test("Unblock removes the row and toasts", async () => {
    routeFetch((url, init) => (url === "/api/blocks/u9" && init?.method === "DELETE" ? { status: 204 } : undefined));
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Unblock Faraz Ahmed" }));
    expect(await screen.findByText("Faraz Ahmed unblocked")).toBeTruthy();
    expect(await screen.findByText("You haven't blocked anyone.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Blocked people" }));
  });

  test("Unblock fails: row stays, error shown, no toast", async () => {
    routeFetch((url, init) => (url === "/api/blocks/u9" && init?.method === "DELETE" ? { status: 500 } : undefined));
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Unblock Faraz Ahmed" }));
    expect(await screen.findByText("Couldn't unblock Faraz Ahmed. Try again.")).toBeTruthy();
    expect(screen.getByText("Faraz Ahmed")).toBeTruthy();
    expect(screen.queryByText("Faraz Ahmed unblocked")).toBeNull();
  });

  test("a removed user is listed without an Unblock button", async () => {
    routeFetch(undefined, { blocks: { items: [{ id: null, name: "Removed user", department: null, batch: null }] } });
    renderProfile();
    expect(await screen.findByText("Removed user")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Unblock/ })).toBeNull();
  });
});

describe("delete account (BR-023)", () => {
  test("button stays disabled until DELETE is typed, then deletes and goes to /login", async () => {
    routeFetch((url, init) => (url === "/api/me" && init?.method === "DELETE" ? { status: 204 } : undefined));
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Delete account" }));
    const dialog = await screen.findByRole("dialog", { name: "Delete your account?" });
    const confirm = within(dialog).getByRole("button", { name: "Delete account" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Type DELETE to confirm"), { target: { value: "delete" } });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Type DELETE to confirm"), { target: { value: "DELETE" } });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/login"));
    expect(calls.find((c) => c.method === "DELETE" && c.url === "/api/me")?.body).toEqual({ confirm: true });
  });
});

describe("password", () => {
  test("Change sends a reset link to the student's own email", async () => {
    routeFetch((url) => (url === "/api/auth/forgot-password" ? { status: 202 } : undefined));
    renderProfile();
    fireEvent.click(await screen.findByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Reset link sent to hira.khan@gmail.com")).toBeTruthy();
    expect(calls.find((c) => c.url === "/api/auth/forgot-password")?.body).toEqual({ email: "hira.khan@gmail.com" });
  });
});
