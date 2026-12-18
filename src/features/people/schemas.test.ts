import { describe, expect, test } from "vitest";
import { membersQuerySchema, peopleQuerySchema } from "./schemas";

describe("people query", () => {
  test("defaults and empty params", () => {
    expect(peopleQuerySchema.parse({ q: "  ", departmentId: "", year: "" })).toEqual({ limit: 20 });
  });
  test("parses filters", () => {
    const id = "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
    expect(peopleQuerySchema.parse({ q: " Rabia ", departmentId: id, year: "2027", cursor: "20", limit: "10" })).toEqual({
      q: "Rabia",
      departmentId: id,
      year: 2027,
      cursor: "20",
      limit: 10,
    });
  });
  test("rejects bad values", () => {
    expect(peopleQuerySchema.safeParse({ departmentId: "pharmacy" }).success).toBe(false);
    expect(peopleQuerySchema.safeParse({ limit: "500" }).success).toBe(false);
    expect(peopleQuerySchema.safeParse({ cursor: "abc" }).success).toBe(false);
    expect(membersQuerySchema.safeParse({ q: "x".repeat(81) }).success).toBe(false);
  });
});
