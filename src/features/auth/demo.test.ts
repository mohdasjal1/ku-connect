import { describe, expect, test } from "vitest";
import { findDemoAccount, visibleDemoAccounts } from "./demo";

describe("demo accounts (Q-08, Q-26)", () => {
  test("nothing is visible when demo login is off", () => {
    expect(visibleDemoAccounts({ DEMO_LOGIN_ENABLED: "false", DEMO_LOGIN_ADMIN_ENABLED: "true" })).toEqual([]);
    expect(visibleDemoAccounts({})).toEqual([]);
  });

  test("students only by default: the Admin row needs its own flag (Q-26)", () => {
    const keys = visibleDemoAccounts({ DEMO_LOGIN_ENABLED: "true" }).map((a) => a.key);
    expect(keys).toEqual(["hira", "bilal", "sana", "usman"]);
  });

  test("Admin row appears only with DEMO_LOGIN_ADMIN_ENABLED=true (demo-only project)", () => {
    const keys = visibleDemoAccounts({ DEMO_LOGIN_ENABLED: "true", DEMO_LOGIN_ADMIN_ENABLED: "true" }).map((a) => a.key);
    expect(keys).toEqual(["hira", "bilal", "sana", "usman", "admin"]);
  });

  test("findDemoAccount refuses hidden or unknown accounts", () => {
    expect(findDemoAccount("admin", { DEMO_LOGIN_ENABLED: "true" })).toBeNull();
    expect(findDemoAccount("nobody", { DEMO_LOGIN_ENABLED: "true" })).toBeNull();
    expect(findDemoAccount("hira", { DEMO_LOGIN_ENABLED: "false" })).toBeNull();
    expect(findDemoAccount("hira", { DEMO_LOGIN_ENABLED: "true" })?.email).toBe("hira.khan@example.com");
  });
});
