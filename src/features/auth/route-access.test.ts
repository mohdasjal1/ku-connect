import { describe, expect, test } from "vitest";
import { routeDecision } from "./route-access";

const student = { role: "STUDENT" as const };
const admin = { role: "ADMIN" as const };

describe("routeDecision (USER_ROLES_AND_PERMISSIONS route table)", () => {
  test.each(["/", "/login", "/signup", "/forgot-password"])("visitor may open %s", (path) => {
    expect(routeDecision(path, "", null)).toEqual({ action: "next" });
  });

  test.each(["/trip", "/guide", "/guide/first-week"])("everyone may open %s", (path) => {
    expect(routeDecision(path, "", null)).toEqual({ action: "next" });
    expect(routeDecision(path, "", student)).toEqual({ action: "next" });
  });

  test.each([
    ["/home", ""],
    ["/batch/members", ""],
    ["/walls/department/abc", ""],
    ["/posts/123", "?sort=new"],
    ["/messages", ""],
    ["/admin/users", ""],
  ])("visitor on protected %s%s → /login?next=", (path, search) => {
    expect(routeDecision(path, search, null)).toEqual({ action: "redirect", to: `/login?next=${encodeURIComponent(path + search)}` });
  });

  test.each(["/", "/login", "/signup", "/forgot-password"])("signed-in student on %s → /home", (path) => {
    expect(routeDecision(path, "", student)).toEqual({ action: "redirect", to: "/home" });
  });

  test("signed-in admin on an auth page → /admin/users", () => {
    expect(routeDecision("/login", "", admin)).toEqual({ action: "redirect", to: "/admin/users" });
  });

  test("/reset-password stays open with a session (the email link creates a recovery session)", () => {
    expect(routeDecision("/reset-password", "", student)).toEqual({ action: "next" });
    expect(routeDecision("/reset-password", "?error=expired", null)).toEqual({ action: "next" });
  });

  test("students reach student pages; /admin role checks are left to the page (AC24 shows 'no access')", () => {
    expect(routeDecision("/home", "", student)).toEqual({ action: "next" });
    expect(routeDecision("/admin/users", "", student)).toEqual({ action: "next" });
  });

  test("unknown paths fall through to Next.js (404 page)", () => {
    expect(routeDecision("/nope", "", null)).toEqual({ action: "next" });
  });
});
