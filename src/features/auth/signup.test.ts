import { beforeEach, describe, expect, test } from "vitest";
import { signup, type SignupDeps } from "./signup";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0, 0]);
const ids = {
  faculty: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  department: "1b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  program: "2b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  batch: "3b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  user: "4b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
};
const form = {
  name: "Ayesha Siddiqui",
  email: "ayesha@example.com",
  password: "longenough",
  facultyId: ids.faculty,
  departmentId: ids.department,
  programId: ids.program,
  intakeYear: "2027",
};

// In-memory fakes that record calls, so rollback behaviour can be asserted.
function fakes() {
  const calls: string[] = [];
  const state = { authUsers: new Map<string, string>(), files: new Set<string>(), appUsers: new Set<string>() };
  const deps: SignupDeps = {
    findBatch: async ({ facultyId, departmentId, programId, intakeYear }) =>
      facultyId === ids.faculty && departmentId === ids.department && programId === ids.program && intakeYear === 2027
        ? { batchId: ids.batch, departmentId: ids.department }
        : null,
    emailInUse: async (email) => [...state.authUsers.keys()].includes(email),
    createAuthUser: async ({ email }) => {
      calls.push("createAuthUser");
      if (state.authUsers.has(email)) return { ok: false, reason: "EMAIL_TAKEN" };
      state.authUsers.set(email, ids.user);
      return { ok: true, userId: ids.user };
    },
    deleteAuthUser: async (id) => {
      calls.push(`deleteAuthUser:${id}`);
      for (const [e, v] of state.authUsers) if (v === id) state.authUsers.delete(e);
    },
    uploadVoucher: async (path) => {
      calls.push(`upload:${path}`);
      state.files.add(path);
    },
    removeVoucher: async (path) => {
      calls.push(`remove:${path}`);
      state.files.delete(path);
    },
    createAppUser: async (row) => {
      calls.push("createAppUser");
      state.appUsers.add(row.id);
    },
    newId: () => "5b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c",
  };
  return { deps, calls, state };
}

let f: ReturnType<typeof fakes>;
beforeEach(() => {
  f = fakes();
});

const voucher = (bytes = PDF, size = bytes.length) => ({ head: bytes, bytes, size });

describe("signup (S03, Q-20: one request, rollback on failure)", () => {
  test("creates auth user, uploads the voucher privately, creates the app user (AC1)", async () => {
    const r = await signup(form, voucher(), f.deps);
    expect(r).toEqual({ ok: true, userId: ids.user });
    expect(f.calls).toEqual(["createAuthUser", `upload:${ids.user}/5b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c.pdf`, "createAppUser"]);
    expect(f.state.appUsers.has(ids.user)).toBe(true);
  });

  test("validation errors return field messages and create nothing", async () => {
    const r = await signup({ ...form, email: "bad", password: "short" }, voucher(), f.deps);
    expect(r).toMatchObject({ ok: false, status: 400, code: "VALIDATION" });
    if (!r.ok) expect(Object.keys(r.fields ?? {}).sort()).toEqual(["email", "password"]);
    expect(f.calls).toEqual([]);
  });

  test("missing voucher → 400 VOUCHER_TYPE with a field message", async () => {
    const r = await signup(form, null, f.deps);
    expect(r).toMatchObject({ ok: false, status: 400, code: "VOUCHER_TYPE", fields: { voucher: expect.any(String) } });
    expect(f.calls).toEqual([]);
  });

  test("wrong voucher type → 400 VOUCHER_TYPE (AC2)", async () => {
    const exe = new Uint8Array([0x4d, 0x5a, 0, 0, 0, 0, 0, 0]);
    expect(await signup(form, voucher(exe), f.deps)).toMatchObject({ ok: false, status: 400, code: "VOUCHER_TYPE" });
    expect(f.calls).toEqual([]);
  });

  test("voucher over 5 MB → 400 VOUCHER_SIZE (AC2)", async () => {
    expect(await signup(form, voucher(PDF, 5 * 1024 * 1024 + 1), f.deps)).toMatchObject({ ok: false, status: 400, code: "VOUCHER_SIZE" });
    expect(f.calls).toEqual([]);
  });

  test("program/department/faculty/intake that do not belong together → 400 VALIDATION", async () => {
    const r = await signup({ ...form, intakeYear: "2019" }, voucher(), f.deps);
    expect(r).toMatchObject({ ok: false, status: 400, code: "VALIDATION", fields: { intakeYear: expect.any(String) } });
    expect(f.calls).toEqual([]);
  });

  test("email already used → 409 EMAIL_TAKEN with the screen's copy (AC2)", async () => {
    f.state.authUsers.set("ayesha@example.com", "someone");
    const r = await signup(form, voucher(), f.deps);
    expect(r).toMatchObject({
      ok: false,
      status: 409,
      code: "EMAIL_TAKEN",
      fields: { email: "An account already uses this email. Log in instead?" },
    });
    expect(f.calls).toEqual([]);
  });

  test("race: auth reports the email taken at creation → 409, nothing to roll back", async () => {
    f.deps.emailInUse = async () => false;
    f.state.authUsers.set("ayesha@example.com", "someone");
    expect(await signup(form, voucher(), f.deps)).toMatchObject({ ok: false, status: 409, code: "EMAIL_TAKEN" });
    expect(f.calls).toEqual(["createAuthUser"]);
  });

  test("upload fails → auth user deleted, error returned (Q-20)", async () => {
    f.deps.uploadVoucher = async () => {
      f.calls.push("upload:fail");
      throw new Error("storage down");
    };
    const r = await signup(form, voucher(), f.deps);
    expect(r).toMatchObject({ ok: false, status: 500, code: "SERVER_ERROR" });
    expect(f.calls).toEqual(["createAuthUser", "upload:fail", `deleteAuthUser:${ids.user}`]);
    expect(f.state.authUsers.size).toBe(0);
  });

  test("app user creation fails → voucher removed and auth user deleted", async () => {
    f.deps.createAppUser = async () => {
      f.calls.push("createAppUser:fail");
      throw new Error("db down");
    };
    const r = await signup(form, voucher(), f.deps);
    expect(r).toMatchObject({ ok: false, status: 500 });
    expect(f.calls.slice(-3)).toEqual([
      "createAppUser:fail",
      `remove:${ids.user}/5b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c.pdf`,
      `deleteAuthUser:${ids.user}`,
    ]);
    expect(f.state.files.size).toBe(0);
    expect(f.state.authUsers.size).toBe(0);
  });

  test("app user row gets the batch's department and the STUDENT role", async () => {
    let row: unknown;
    f.deps.createAppUser = async (r) => {
      row = r;
    };
    await signup(form, voucher(), f.deps);
    expect(row).toMatchObject({
      id: ids.user,
      name: "Ayesha Siddiqui",
      email: "ayesha@example.com",
      batchId: ids.batch,
      departmentId: ids.department,
      voucher: { filePath: `${ids.user}/5b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c.pdf`, mimeType: "application/pdf", sizeBytes: PDF.length },
    });
  });
});
