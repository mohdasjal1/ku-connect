import { expect, test } from "vitest";
import { toSelfUser } from "./serializers";

test("toSelfUser adds the owner's own private fields to the public shape (GET /api/me)", () => {
  const createdAt = new Date("2026-12-18T10:00:00Z");
  const self = toSelfUser({
    id: "11111111-1111-4111-8111-111111111111",
    name: "Hira Khan",
    email: "hira.khan@example.com",
    role: "STUDENT",
    points: 12,
    batchChanged: false,
    banned: false,
    deletedAt: null,
    createdAt,
    department: { id: "22222222-2222-4222-8222-222222222222", shortName: "UBIT", name: "Computer Science (UBIT)" },
    batch: { id: "33333333-3333-4333-8333-333333333333", intakeYear: 2027, program: { code: "BSCS", id: "44444444-4444-4444-8444-444444444444", name: "BS Computer Science" } },
  });
  expect(self).toEqual({
    id: "11111111-1111-4111-8111-111111111111",
    name: "Hira Khan",
    department: { id: "22222222-2222-4222-8222-222222222222", shortName: "UBIT" },
    batch: { id: "33333333-3333-4333-8333-333333333333", label: "BSCS 2027" },
    email: "hira.khan@example.com",
    role: "STUDENT",
    points: 12,
    batchChanged: false,
    createdAt: "2026-12-18T10:00:00.000Z",
    departmentName: "Computer Science (UBIT)",
    program: { id: "44444444-4444-4444-8444-444444444444", name: "BS Computer Science" },
    intakeYear: 2027,
  });
});

test("toSelfUser for the admin (no department, no batch): new fields are null", () => {
  const self = toSelfUser({
    id: "11111111-1111-4111-8111-111111111111",
    name: "Admin",
    email: "admin@example.com",
    role: "ADMIN",
    points: 0,
    batchChanged: false,
    banned: false,
    deletedAt: null,
    createdAt: new Date("2026-12-18T10:00:00Z"),
    department: null,
    batch: null,
  });
  expect(self).toMatchObject({ departmentName: null, program: null, intakeYear: null, department: null, batch: null });
});
