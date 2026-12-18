import { describe, expect, test } from "vitest";
import { fieldErrors, forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "./schemas";

const valid = {
  name: "Ayesha Siddiqui",
  email: "Ayesha@Example.com ",
  password: "longenough",
  facultyId: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  departmentId: "1b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  programId: "2b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  intakeYear: "2027",
};

describe("signupSchema (S03, FR-002)", () => {
  test("accepts valid input, trims and lower-cases the email, coerces intake year", () => {
    const r = signupSchema.parse(valid);
    expect(r.email).toBe("ayesha@example.com");
    expect(r.intakeYear).toBe(2027);
    expect(r.name).toBe("Ayesha Siddiqui");
  });

  test.each([
    ["name", { name: "  " }, "Enter your full name."],
    ["email", { email: "ayesha" }, "Enter a full email address, like name@gmail.com."],
    ["password", { password: "short" }, "Use at least 8 characters."],
    ["programId", { programId: "not-a-uuid" }, "Choose your program."],
    ["intakeYear", { intakeYear: "abc" }, "Choose your intake year."],
  ])("rejects a bad %s with the screen's message", (field, override, message) => {
    const r = signupSchema.safeParse({ ...valid, ...override });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)[field]).toBe(message);
  });

  test("rejects names over 80 characters (column limit)", () => {
    expect(signupSchema.safeParse({ ...valid, name: "a".repeat(81) }).success).toBe(false);
  });

  test("rejects passwords over 72 characters (bcrypt limit)", () => {
    expect(signupSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
  });
});

describe("loginSchema (S02)", () => {
  test("requires email and password", () => {
    const r = loginSchema.safeParse({ email: "", password: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(fieldErrors(r.error)).sort()).toEqual(["email", "password"]);
  });

  test("does not apply the 8-character rule on login (old passwords still work)", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("forgotPasswordSchema (S04) and resetPasswordSchema (S24)", () => {
  test("forgot needs a valid email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "nope" }).success).toBe(false);
  });

  test("reset needs 8+ characters and matching confirmation", () => {
    const mismatch = resetPasswordSchema.safeParse({ password: "newpassword", confirm: "different1" });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) expect(fieldErrors(mismatch.error).confirm).toBe("Passwords don't match.");
    expect(resetPasswordSchema.safeParse({ password: "newpassword", confirm: "newpassword" }).success).toBe(true);
  });
});
