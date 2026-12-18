import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { adminPrisma, serviceClient } from "../db/helpers";
import { assertServerUp, Session } from "./client";

// T-03 acceptance tests over HTTP against the running app (see vitest.api.config.mts).
// Creates its own test students and removes them (auth user, users row, voucher row and file) after.

const db = adminPrisma();
const service = serviceClient();
const created: string[] = []; // emails to clean up
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, ...new Array(64).fill(0x20)]);

let structure: { facultyId: string; departmentId: string; programId: string; intakeYear: number };

const newEmail = () => {
  const email = `t03-${randomUUID().slice(0, 8)}@example.com`;
  created.push(email);
  return email;
};

function signupForm(email: string, voucher: Blob | null, overrides: Record<string, string> = {}) {
  const fd = new FormData();
  const fields = {
    name: "Test Student",
    email,
    password: "test-password-123",
    facultyId: structure.facultyId,
    departmentId: structure.departmentId,
    programId: structure.programId,
    intakeYear: String(structure.intakeYear),
    ...overrides,
  };
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  if (voucher) fd.set("voucher", voucher, "voucher.pdf");
  return fd;
}

beforeAll(async () => {
  await assertServerUp();
  const res = await new Session().fetch("/api/structure");
  expect(res.status).toBe(200);
  const body = await res.json();
  const faculty = body.faculties.find((f: { departments: unknown[] }) => f.departments.length > 0);
  const dept = faculty.departments.find((d: { programs: unknown[] }) => d.programs.length > 0);
  structure = { facultyId: faculty.id, departmentId: dept.id, programId: dept.programs[0].id, intakeYear: body.intakeYears[0] };
});

afterAll(async () => {
  for (const email of created) {
    const user = await db.user.findUnique({ where: { email }, select: { id: true, voucher: { select: { filePath: true } } } });
    if (user?.voucher) await service.storage.from("vouchers").remove([user.voucher.filePath]);
    if (user) {
      await db.voucherUpload.deleteMany({ where: { userId: user.id } });
      await db.user.delete({ where: { id: user.id } });
    }
    const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
    const authUser = data.users.find((u) => u.email === email);
    if (authUser) await service.auth.admin.deleteUser(authUser.id);
  }
  await db.$disconnect();
});

describe("GET /api/structure", () => {
  test("returns faculties › departments › programs and intake years, nothing private", async () => {
    const body = await (await new Session().fetch("/api/structure")).json();
    expect(body.faculties.length).toBeGreaterThan(0);
    expect(body.intakeYears).toContain(2027);
    expect(JSON.stringify(body)).not.toMatch(/@|email/i);
  });
});

describe("POST /api/auth/signup (AC1, AC2)", () => {
  test("creates an active student, signs them in, stores the voucher privately", async () => {
    const s = new Session();
    const email = newEmail();
    const res = await s.fetch("/api/auth/signup", { method: "POST", body: signupForm(email, new Blob([PDF], { type: "application/pdf" })) });
    expect(res.status).toBe(201);
    const { user } = await res.json();
    expect(user).toMatchObject({ email, role: "STUDENT", name: "Test Student" });
    expect(user.batch.label).toMatch(/\d{4}$/);
    expect(s.hasSession()).toBe(true);

    // Signed in right away (BR-001): /api/me works with the cookie.
    const me = await s.fetch("/api/me");
    expect(me.status).toBe(200);
    expect((await me.json()).email).toBe(email);

    // Voucher row + private file exist; the file is not publicly readable.
    const row = await db.voucherUpload.findFirstOrThrow({ where: { user: { email } } });
    expect(row.mimeType).toBe("application/pdf");
    expect(row.filePath.startsWith(user.id + "/")).toBe(true);
    const { data } = service.storage.from("vouchers").getPublicUrl(row.filePath);
    expect((await fetch(data.publicUrl)).ok).toBe(false);
  });

  test("duplicate email → 409 EMAIL_TAKEN with the screen copy", async () => {
    const email = newEmail();
    const voucher = () => new Blob([PDF], { type: "application/pdf" });
    expect((await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, voucher()) })).status).toBe(201);
    const res = await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, voucher()) });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatchObject({ code: "EMAIL_TAKEN", fields: { email: "An account already uses this email. Log in instead?" } });
  });

  test("wrong voucher type → 400 VOUCHER_TYPE, no account created", async () => {
    const email = newEmail();
    const exe = new Blob([new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0])], { type: "application/pdf" });
    const res = await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, exe) });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VOUCHER_TYPE");
    expect(await db.user.count({ where: { email } })).toBe(0);
  });

  test("voucher over 5 MB → 400 VOUCHER_SIZE, no account created", async () => {
    const email = newEmail();
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set(PDF);
    const res = await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, new Blob([big])) });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VOUCHER_SIZE");
    expect(await db.user.count({ where: { email } })).toBe(0);
  });

  test("invalid fields → 400 VALIDATION with field messages", async () => {
    const res = await new Session().fetch("/api/auth/signup", {
      method: "POST",
      body: signupForm("not-an-email", new Blob([PDF]), { password: "short" }),
    });
    expect(res.status).toBe(400);
    const { error } = await res.json();
    expect(error.code).toBe("VALIDATION");
    expect(Object.keys(error.fields).sort()).toEqual(["email", "password"]);
  });
});

describe("POST /api/auth/login (S02, AC22)", () => {
  test("wrong password → 401 with one generic message, no session", async () => {
    const s = new Session();
    const res = await s.json("/api/auth/login", { email: "hira.khan@example.com", password: "definitely-wrong" });
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(s.hasSession()).toBe(false);
  });

  test("unknown email gives the same answer as a wrong password (no enumeration)", async () => {
    const res = await new Session().json("/api/auth/login", { email: "nobody-here@example.com", password: "whatever-123" });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("INVALID_CREDENTIALS");
  });

  test("banned account → 403 BANNED and no session cookie survives", async () => {
    const email = newEmail();
    expect((await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, new Blob([PDF])) })).status).toBe(201);
    await db.user.update({ where: { email }, data: { banned: true } });

    const s = new Session();
    const res = await s.json("/api/auth/login", { email, password: "test-password-123" });
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatchObject({ code: "BANNED", message: "This account has been suspended." });
    expect((await s.fetch("/api/me")).status).toBe(401);
  });

  test("login → /api/me → logout → /api/me is 401", async () => {
    const email = newEmail();
    expect((await new Session().fetch("/api/auth/signup", { method: "POST", body: signupForm(email, new Blob([PDF])) })).status).toBe(201);
    const s = new Session();
    expect((await s.json("/api/auth/login", { email: email.toUpperCase(), password: "test-password-123" })).status).toBe(200);
    expect((await s.fetch("/api/me")).status).toBe(200);
    expect((await s.fetch("/api/auth/logout", { method: "POST" })).status).toBe(204);
    expect((await s.fetch("/api/me")).status).toBe(401);
  });
});

describe("demo accounts (AC3, Q-08, Q-26) — needs DEMO_LOGIN_ENABLED=true in the running app", () => {
  test("lists the four demo students with public fields only", async () => {
    const res = await new Session().fetch("/api/auth/demo-accounts");
    expect(res.status).toBe(200);
    const { items } = await res.json();
    expect(items.map((i: { id: string }) => i.id).slice(0, 4)).toEqual(["hira", "bilal", "sana", "usman"]);
    expect(items[0]).toEqual({ id: "hira", name: "Hira Khan", department: "UBIT", batch: "BSCS 2027", tag: "fresher" });
    expect(JSON.stringify(items)).not.toMatch(/@/);
  });

  test.each(["hira", "bilal", "sana", "usman"])("one click signs in as %s", async (id) => {
    const s = new Session();
    const res = await s.json("/api/auth/demo-login", { demoAccountId: id });
    expect(res.status).toBe(200);
    expect((await res.json()).user.role).toBe("STUDENT");
    expect((await s.fetch("/api/me")).status).toBe(200);
  });

  test("unknown demo account → 404", async () => {
    expect((await new Session().json("/api/auth/demo-login", { demoAccountId: "nobody" })).status).toBe(404);
  });
});

describe("GET /api/me", () => {
  test("401 without a session", async () => {
    const res = await new Session().fetch("/api/me");
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHENTICATED");
  });
});

describe("POST /api/auth/forgot-password (S04)", () => {
  test("invalid email → 400 with the screen copy", async () => {
    const res = await new Session().json("/api/auth/forgot-password", { email: "nope" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.email).toBe("Enter a full email address, like name@gmail.com.");
  });
  // A real reset email is not sent here: the free plan allows only a few per hour (Q-07). Manual test.
});

describe("POST /api/auth/reset-password (S24)", () => {
  test("without a recovery session → 401 'This link has expired'", async () => {
    const res = await new Session().json("/api/auth/reset-password", { password: "newpassword1", confirm: "newpassword1" });
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toBe("This link has expired. Request a new one.");
  });
});

describe("page redirects (proxy.ts)", () => {
  test("visitor on /home → /login?next=%2Fhome", async () => {
    const res = await new Session().fetch("/home");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toMatch(/\/login\?next=%2Fhome$/);
  });

  test("signed-in student on /login → /home", async () => {
    const s = new Session();
    expect((await s.json("/api/auth/demo-login", { demoAccountId: "hira" })).status).toBe(200);
    const res = await s.fetch("/login");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toMatch(/\/home$/);
  });
});
