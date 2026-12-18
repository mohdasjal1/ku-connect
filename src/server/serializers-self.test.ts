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
    department: { id: "22222222-2222-4222-8222-222222222222", shortName: "UBIT" },
    batch: { id: "33333333-3333-4333-8333-333333333333", intakeYear: 2027, program: { code: "BSCS" } },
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
  });
});
