// AC17: browsers cannot write any table; message rows are readable only by participants of their
// own (accepted) conversations. Runs against the live Supabase dev project.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PrismaClient } from "@/generated/prisma/client";
import { adminPrisma, anonClient, signedInClient } from "./helpers";

const RLS_TEST = "rls-test";
let prisma: PrismaClient;
let hira: SupabaseClient;
const ids: Record<string, string> = {};
const createdConversations: string[] = [];

function pair(a: string, b: string) {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

beforeAll(async () => {
  prisma = adminPrisma();
  for (const key of ["hira.khan", "bilal.ahmed", "sana.qureshi", "usman.raza"]) {
    const u = await prisma.user.findUniqueOrThrow({ where: { email: `${key}@example.com` }, select: { id: true } });
    ids[key] = u.id;
  }
  hira = await signedInClient("hira.khan@example.com");

  // Three conversations, each with one message:
  //   hira–bilal ACCEPTED   → hira can read
  //   bilal–sana ACCEPTED   → hira is not a participant
  //   hira–usman REQUESTED  → hira participates but it is not accepted (read through the API instead)
  const setups = [
    { a: ids["hira.khan"], b: ids["bilal.ahmed"], status: "ACCEPTED" as const, body: `${RLS_TEST}: visible to hira` },
    { a: ids["bilal.ahmed"], b: ids["sana.qureshi"], status: "ACCEPTED" as const, body: `${RLS_TEST}: other people's chat` },
    { a: ids["hira.khan"], b: ids["usman.raza"], status: "REQUESTED" as const, body: `${RLS_TEST}: pending request` },
  ];
  for (const s of setups) {
    const c = await prisma.conversation.upsert({
      where: { userAId_userBId: pair(s.a, s.b) },
      update: { status: s.status, requesterId: s.a },
      create: { ...pair(s.a, s.b), requesterId: s.a, status: s.status },
    });
    createdConversations.push(c.id);
    await prisma.message.create({ data: { conversationId: c.id, senderId: s.a, body: s.body } });
  }
});

afterAll(async () => {
  await prisma.message.deleteMany({ where: { body: { startsWith: RLS_TEST } } });
  await prisma.conversation.deleteMany({ where: { id: { in: createdConversations } } });
  await prisma.faculty.deleteMany({ where: { name: { startsWith: RLS_TEST } } });
  await prisma.$disconnect();
});

describe("RLS configuration (catalog)", () => {
  test("every table in the public schema has RLS enabled", async () => {
    const rows = await prisma.$queryRaw<{ tablename: string; rowsecurity: boolean }[]>`
      select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename`;
    expect(rows.length).toBeGreaterThanOrEqual(23);
    expect(rows.filter((r) => !r.rowsecurity).map((r) => r.tablename)).toEqual([]);
  });

  test("browser roles hold exactly one table privilege: SELECT on messages for authenticated", async () => {
    const grants = await prisma.$queryRaw<{ table_name: string; grantee: string; privilege_type: string }[]>`
      select table_name, grantee, privilege_type from information_schema.role_table_grants
      where table_schema = 'public' and grantee in ('anon', 'authenticated') order by 1, 2, 3`;
    expect(grants).toEqual([{ table_name: "messages", grantee: "authenticated", privilege_type: "SELECT" }]);
  });

  test("the only policy in public is the SELECT on messages for authenticated users", async () => {
    const policies = await prisma.$queryRaw<{ tablename: string; cmd: string; roles: string[] }[]>`
      select tablename, cmd, roles::text[] as roles from pg_policies where schemaname = 'public'`;
    expect(policies).toEqual([{ tablename: "messages", cmd: "SELECT", roles: ["authenticated"] }]);
  });
});

describe("browser writes are denied (AC17)", () => {
  test("anon cannot insert a valid row", async () => {
    const { error } = await anonClient().from("faculties").insert({ id: crypto.randomUUID(), name: `${RLS_TEST} anon` });
    expect(error?.code).toBe("42501"); // insufficient_privilege / RLS violation
  });

  test("signed-in student cannot insert a valid row", async () => {
    const { error } = await hira.from("faculties").insert({ id: crypto.randomUUID(), name: `${RLS_TEST} student` });
    expect(error?.code).toBe("42501");
  });

  test("signed-in student cannot insert a message, even into their own accepted conversation", async () => {
    const { error } = await hira.from("messages").insert({
      id: crypto.randomUUID(),
      conversation_id: createdConversations[0],
      sender_id: ids["hira.khan"],
      body: `${RLS_TEST}: direct insert`,
    });
    expect(error?.code).toBe("42501");
  });

  test("signed-in student cannot update their own user row (e.g. make themselves admin)", async () => {
    await hira.from("users").update({ role: "ADMIN", name: "Hacked" }).eq("id", ids["hira.khan"]);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: ids["hira.khan"] }, select: { role: true, name: true } });
    expect(after).toEqual({ role: "STUDENT", name: "Hira Khan" });
  });

  test("signed-in student cannot delete posts", async () => {
    const before = await prisma.post.count();
    await hira.from("posts").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    expect(await prisma.post.count()).toBe(before);
  });
});

describe("browser reads are denied except own messages", () => {
  test("anon and students read nothing from users (no emails, AC16)", async () => {
    const anon = await anonClient().from("users").select("*");
    const student = await hira.from("users").select("*");
    expect(anon.data ?? []).toEqual([]);
    expect(student.data ?? []).toEqual([]);
  });

  test("a student reads only messages of their own accepted conversations", async () => {
    const { data, error } = await hira.from("messages").select("body").like("body", `${RLS_TEST}%`);
    expect(error).toBeNull();
    expect((data ?? []).map((m) => m.body)).toEqual([`${RLS_TEST}: visible to hira`]);
  });

  test("anon reads no messages", async () => {
    const { data } = await anonClient().from("messages").select("body");
    expect(data ?? []).toEqual([]);
  });
});
