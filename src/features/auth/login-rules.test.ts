import { describe, expect, test } from "vitest";
import { homePathFor, loginOutcome, safeNextPath } from "./login-rules";

const ok = { banned: false, deletedAt: null };

describe("loginOutcome (S02, BR-015, BR-023)", () => {
  test("no app user row behind the auth account → generic invalid credentials", () => {
    expect(loginOutcome(null)).toEqual({ ok: false, status: 401, code: "INVALID_CREDENTIALS" });
  });

  test("deleted account → generic invalid credentials (no hint the email exists)", () => {
    expect(loginOutcome({ ...ok, deletedAt: new Date() })).toEqual({ ok: false, status: 401, code: "INVALID_CREDENTIALS" });
  });

  test("banned account → 403 BANNED (AC22)", () => {
    expect(loginOutcome({ ...ok, banned: true })).toEqual({ ok: false, status: 403, code: "BANNED" });
  });

  test("active account (student or admin) → ok", () => {
    expect(loginOutcome(ok)).toEqual({ ok: true });
  });
});

describe("homePathFor (USER_ROLES route table)", () => {
  test("students land on Home, the admin on Admin users", () => {
    expect(homePathFor("STUDENT")).toBe("/home");
    expect(homePathFor("ADMIN")).toBe("/admin/users");
  });
});

describe("safeNextPath (?next= after login)", () => {
  test.each([
    ["/walls", "/walls"],
    ["/posts/abc?x=1", "/posts/abc?x=1"],
    [null, null],
    ["", null],
    ["https://evil.example", null], // open redirect
    ["//evil.example", null], // protocol-relative open redirect
    ["/\\evil.example", null],
    ["walls", null],
    ["/login", null], // never loop back to auth pages
  ])("%s → %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});
