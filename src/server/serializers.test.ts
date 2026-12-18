import { describe, expect, test } from "vitest";
import { REMOVED_USER, batchLabel, toPublicUser, type PublicUserSource } from "./serializers";

const student: PublicUserSource = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hira Khan",
  banned: false,
  deletedAt: null,
  department: { id: "22222222-2222-4222-8222-222222222222", shortName: "UBIT" },
  batch: { id: "33333333-3333-4333-8333-333333333333", intakeYear: 2027, program: { code: "BSCS" } },
};

describe("toPublicUser (BR-003)", () => {
  test("returns only id, name, department and batch", () => {
    expect(toPublicUser(student)).toEqual({
      id: student.id,
      name: "Hira Khan",
      department: { id: "22222222-2222-4222-8222-222222222222", shortName: "UBIT" },
      batch: { id: "33333333-3333-4333-8333-333333333333", label: "BSCS 2027" },
    });
  });

  test("never leaks email, role, voucher, home or other private fields (AC16)", () => {
    const withPrivate = {
      ...student,
      email: "hira@example.com",
      role: "STUDENT",
      points: 40,
      voucher: { filePath: "vouchers/x/y.pdf" },
      savedHome: { lat: 24.9, lng: 67.1 },
      department: { ...student.department, name: "Computer Science (UBIT)", facultyId: "f" },
    };
    const out = toPublicUser(withPrivate as PublicUserSource);
    expect(Object.keys(out).sort()).toEqual(["batch", "department", "id", "name"]);
    expect(Object.keys(out.department ?? {}).sort()).toEqual(["id", "shortName"]);
    expect(JSON.stringify(out)).not.toMatch(/example\.com|vouchers|24\.9|STUDENT|40/);
  });

  test("banned user becomes 'Removed user' with no identity (BR-015)", () => {
    expect(toPublicUser({ ...student, banned: true })).toEqual(REMOVED_USER);
  });

  test("deleted user becomes 'Removed user' (BR-023)", () => {
    expect(toPublicUser({ ...student, deletedAt: new Date("2026-12-01") })).toEqual(REMOVED_USER);
  });

  test("REMOVED_USER is the documented shape", () => {
    expect(REMOVED_USER).toEqual({ id: null, name: "Removed user", department: null, batch: null });
  });

  test("admin (no batch, Q-17) keeps the name with null department and batch", () => {
    expect(toPublicUser({ ...student, name: "Admin", department: null, batch: null })).toEqual({
      id: student.id,
      name: "Admin",
      department: null,
      batch: null,
    });
  });
});

describe("batchLabel", () => {
  test("is program code plus intake year", () => {
    expect(batchLabel({ intakeYear: 2024, program: { code: "PharmD" } })).toBe("PharmD 2024");
  });
});
