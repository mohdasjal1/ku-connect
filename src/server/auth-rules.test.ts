import { describe, expect, test } from "vitest";
import { ApiError } from "./errors";
import { assertAccess, type SessionUser } from "./auth-rules";

const base: SessionUser = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hira Khan",
  email: "hira@example.com",
  role: "STUDENT",
  banned: false,
  deletedAt: null,
  batchId: "33333333-3333-4333-8333-333333333333",
  departmentId: "22222222-2222-4222-8222-222222222222",
};
const admin: SessionUser = { ...base, id: "44444444-4444-4444-8444-444444444444", name: "Admin", role: "ADMIN", batchId: null, departmentId: null };

function errorOf(fn: () => unknown): ApiError {
  try {
    fn();
  } catch (e) {
    if (e instanceof ApiError) return e;
    throw e;
  }
  throw new Error("expected an ApiError");
}

describe("assertAccess", () => {
  test("no session → 401 UNAUTHENTICATED", () => {
    const e = errorOf(() => assertAccess(null, "STUDENT"));
    expect([e.status, e.code]).toEqual([401, "UNAUTHENTICATED"]);
  });

  test("banned student → 403 BANNED (BR-015, AC22)", () => {
    const e = errorOf(() => assertAccess({ ...base, banned: true }, "STUDENT"));
    expect([e.status, e.code]).toEqual([403, "BANNED"]);
  });

  test("banned admin is also rejected", () => {
    const e = errorOf(() => assertAccess({ ...admin, banned: true }, "ADMIN"));
    expect([e.status, e.code]).toEqual([403, "BANNED"]);
  });

  test("deleted account → 401 (BR-023: cannot act any more)", () => {
    const e = errorOf(() => assertAccess({ ...base, deletedAt: new Date() }, "STUDENT"));
    expect([e.status, e.code]).toEqual([401, "UNAUTHENTICATED"]);
  });

  test("student on an admin route → 403 FORBIDDEN (AC24)", () => {
    const e = errorOf(() => assertAccess(base, "ADMIN"));
    expect([e.status, e.code]).toEqual([403, "FORBIDDEN"]);
  });

  test("admin on a student-only route → 403 FORBIDDEN", () => {
    const e = errorOf(() => assertAccess(admin, "STUDENT"));
    expect([e.status, e.code]).toEqual([403, "FORBIDDEN"]);
  });

  test("allowed users are returned unchanged", () => {
    expect(assertAccess(base, "STUDENT")).toBe(base);
    expect(assertAccess(admin, "ADMIN")).toBe(admin);
  });
});

describe("ApiError", () => {
  test("serializes to the documented error body without internals", async () => {
    const res = new ApiError(403, "BANNED", "This account is banned.").toResponse();
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "BANNED", message: "This account is banned." } });
  });

  test("includes field errors when given", async () => {
    const res = new ApiError(400, "VALIDATION", "Check the form.", { email: "Enter an email." }).toResponse();
    expect(await res.json()).toEqual({
      error: { code: "VALIDATION", message: "Check the form.", fields: { email: "Enter an email." } },
    });
  });
});
