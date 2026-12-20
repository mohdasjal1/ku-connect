import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SessionProvider, type SessionState } from "@/features/shell/session";
import { AppShell } from "./AppShell";

let pathname = "/home";
vi.mock("next/navigation", () => ({ usePathname: () => pathname, useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => vi.unstubAllGlobals());

const student: SessionState = { status: "signed-in", me: { id: "u1", name: "Hira Khan", role: "STUDENT", department: null, batch: null } };
const admin: SessionState = { status: "signed-in", me: { id: "a1", name: "Admin", role: "ADMIN", department: null, batch: null } };

function stubCount(n: number) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ pendingRequests: n }), { status: 200 })),
  );
}

function renderShell(session: SessionState, variant: "student" | "admin" = "student") {
  return render(
    <SessionProvider initial={session}>
      <AppShell variant={variant}>
        <p>page body</p>
      </AppShell>
    </SessionProvider>,
  );
}

const tabBar = () => document.querySelector(".kc-app-tabs") as HTMLElement;

describe("AppShell (T-04 navigation)", () => {
  test("the five tabs, with the current one marked (and /posts counts as Walls)", () => {
    stubCount(0);
    pathname = "/posts/abc";
    renderShell(student);
    const tabs = within(tabBar()).getAllByRole("link");
    expect(tabs.map((t) => t.textContent)).toEqual(["Home", "My batch", "Walls", "Trip", "More"]);
    expect(within(tabBar()).getByRole("link", { name: "Walls" }).getAttribute("aria-current")).toBe("page");
    expect(within(tabBar()).getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
  });

  test("sidebar collapses to icons and back; the choice is remembered; links keep their names (D-217)", async () => {
    stubCount(0);
    pathname = "/home";
    window.localStorage.removeItem("kc-sidebar-collapsed");
    const { container, unmount } = renderShell(student);
    const app = container.querySelector(".kc-app") as HTMLElement;
    const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(app.classList.contains("is-collapsed")).toBe(true);
    expect(screen.getByRole("button", { name: "Expand sidebar" }).getAttribute("aria-expanded")).toBe("false");
    expect(window.localStorage.getItem("kc-sidebar-collapsed")).toBe("1");
    const side = container.querySelector(".kc-app-side") as HTMLElement;
    expect(within(side).getByRole("link", { name: "My batch" })).toBeTruthy(); // label hidden visually, still named
    unmount();

    // A new page load starts collapsed.
    const again = renderShell(student);
    await waitFor(() => expect((again.container.querySelector(".kc-app") as HTMLElement).classList.contains("is-collapsed")).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(window.localStorage.getItem("kc-sidebar-collapsed")).toBe("0");
  });

  test("coming-soon and More pages highlight More", () => {
    stubCount(0);
    pathname = "/soon/marketplace";
    renderShell(student);
    expect(within(tabBar()).getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("More / Marketplace")).toBeTruthy();
  });

  test("Messages badge shows the real pending-request count (FR-038)", async () => {
    stubCount(3);
    pathname = "/home";
    renderShell(student);
    expect(await screen.findByRole("link", { name: "Messages, 3 new requests" })).toBeTruthy();
  });

  test("sidebar lists More links and the four sidebar soon modules", () => {
    stubCount(0);
    pathname = "/home";
    renderShell(student);
    const more = screen.getByRole("navigation", { name: "More" });
    const names = within(more).getAllByRole("link").map((l) => l.textContent);
    expect(names).toEqual(["First things first", "Profile", "EventsSoon", "MarketplaceSoon", "Lost and foundSoon", "Student dealsSoon"]);
  });

  test("admin variant: admin nav, no Messages button", () => {
    stubCount(0);
    pathname = "/admin/reports";
    renderShell(admin, "admin");
    expect(within(tabBar()).getByRole("link", { name: "Reports" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: /^Messages/ })).toBeNull();
    expect(screen.getByText("Signed in as Admin")).toBeTruthy();
  });

  test("visitors get the public header with Log in and Sign up, no tab bar", () => {
    pathname = "/trip";
    renderShell({ status: "visitor", me: null });
    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
    expect(screen.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe("/signup");
    expect(tabBar()).toBeNull();
    expect(screen.getByText("page body")).toBeTruthy();
  });
});
