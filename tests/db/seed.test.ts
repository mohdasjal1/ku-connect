// The seed is idempotent: running it again creates no duplicates and keeps the demo accounts intact.
import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { DEMO_ACCOUNTS } from "@/server/demo-accounts";
import { SAMPLE_POSTS } from "../../prisma/seed-data";
import { adminPrisma } from "./helpers";

let prisma: PrismaClient;

async function counts() {
  return {
    faculties: await prisma.faculty.count(),
    departments: await prisma.department.count(),
    programs: await prisma.program.count(),
    batches: await prisma.batch.count(),
    users: await prisma.user.count({ where: { email: { endsWith: "@example.com" } } }),
    posts: await prisma.post.count({ where: { id: { in: SAMPLE_POSTS.map((p) => p.id) } } }),
  };
}

beforeAll(() => {
  prisma = adminPrisma();
});
afterAll(() => prisma.$disconnect());

test("running the seed twice gives the same data", async () => {
  execFileSync(process.execPath, ["--import", "tsx", "prisma/seed.ts"], { stdio: "pipe" });
  const first = await counts();
  execFileSync(process.execPath, ["--import", "tsx", "prisma/seed.ts"], { stdio: "pipe" });
  expect(await counts()).toEqual(first);
  expect(first.users).toBe(DEMO_ACCOUNTS.length);
}, 180_000); // two full seed runs over the network

test("demo accounts match S02, and only the admin has no batch (Q-17)", async () => {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: "@example.com" } },
    select: { email: true, role: true, batchId: true, banned: true },
    orderBy: { email: "asc" },
  });
  expect(users.map((u) => u.email).sort()).toEqual(DEMO_ACCOUNTS.map((a) => a.email).sort());
  for (const u of users) {
    expect(u.banned).toBe(false);
    if (u.role === "ADMIN") expect(u.batchId).toBeNull();
    else expect(u.batchId).not.toBeNull();
  }
  expect(users.filter((u) => u.role === "ADMIN").map((u) => u.email)).toEqual(["admin@example.com"]);
});
