import { describe, expect, test } from "vitest";
import { deleteAccountSchema, nameSchema, programChangeSchema } from "./schemas";

const ID = "11111111-1111-4111-8111-111111111111";

describe("nameSchema (PATCH /api/me)", () => {
  test("trims the name", () => {
    expect(nameSchema.parse({ name: "  Hira Khan " })).toEqual({ name: "Hira Khan" });
  });

  test("a name of only spaces is refused with the signup copy", () => {
    const r = nameSchema.safeParse({ name: "   " });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Enter your full name.");
  });

  test("81 characters is too long", () => {
    const r = nameSchema.safeParse({ name: "a".repeat(81) });
    expect(r.error?.issues[0].message).toBe("Use 80 characters or fewer.");
  });
});

describe("programChangeSchema (POST /api/me/program-change)", () => {
  test("accepts ids and an intake year (string years from a form are coerced)", () => {
    expect(programChangeSchema.parse({ departmentId: ID, programId: ID, intakeYear: "2027" })).toEqual({ departmentId: ID, programId: ID, intakeYear: 2027 });
  });

  test("refuses a missing or malformed choice", () => {
    expect(programChangeSchema.safeParse({ departmentId: "x", programId: ID, intakeYear: 2027 }).success).toBe(false);
    expect(programChangeSchema.safeParse({ departmentId: ID, programId: ID }).success).toBe(false);
  });
});

describe("deleteAccountSchema (DELETE /api/me)", () => {
  test("needs confirm: true exactly", () => {
    expect(deleteAccountSchema.safeParse({ confirm: true }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirm: "true" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
  });
});
