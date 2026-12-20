import { randomBytes, randomUUID } from "node:crypto";
import { expect } from "vitest";
import { adminPrisma, env, serviceClient } from "../db/helpers";
import { Session } from "./client";

// Fixtures for the T-05 walls API tests: throwaway students in seeded batches, signed in over HTTP.
// Everything created here is removed by cleanup() (content first, then users rows, then auth users).

export const db = adminPrisma();
const service = serviceClient();

export type Student = { id: string; email: string; batchId: string; departmentId: string; session: Session };

const BATCHES = {
  bscs2027: { department: "Computer Science (UBIT)", code: "BSCS", intakeYear: 2027 },
  pharmd2024: { department: "Pharmacy", code: "PharmD", intakeYear: 2024 },
} as const;

const createdIds: string[] = [];

export async function createStudent(name: string, batch: keyof typeof BATCHES): Promise<Student> {
  const spec = BATCHES[batch];
  const row = await db.batch.findFirstOrThrow({
    where: { intakeYear: spec.intakeYear, program: { code: spec.code, department: { name: spec.department } } },
    select: { id: true, program: { select: { departmentId: true } } },
  });
  const email = `t05-${randomUUID().slice(0, 8)}@example.com`;
  const password = randomBytes(12).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  createdIds.push(data.user.id);
  await db.user.create({
    data: { id: data.user.id, name, email, batchId: row.id, departmentId: row.program.departmentId },
  });
  const session = new Session();
  const res = await session.json("/api/auth/login", { email, password });
  expect(res.status, `login ${email}`).toBe(200);
  return { id: data.user.id, email, batchId: row.id, departmentId: row.program.departmentId, session };
}

export async function adminSession(): Promise<Session> {
  const session = new Session();
  const res = await session.json("/api/auth/login", { email: "admin@example.com", password: env("DEMO_PASSWORD_ADMIN") });
  expect(res.status, "admin login").toBe(200);
  return session;
}

export async function points(userId: string): Promise<number> {
  return (await db.user.findUniqueOrThrow({ where: { id: userId }, select: { points: true } })).points;
}

export async function cleanup(): Promise<void> {
  const ids = createdIds.splice(0);
  if (ids.length) {
    await db.report.deleteMany({ where: { reporterId: { in: ids } } });
    await db.vote.deleteMany({ where: { userId: { in: ids } } });
    await db.post.updateMany({ where: { authorId: { in: ids } }, data: { acceptedReplyId: null } });
    await db.reply.deleteMany({ where: { authorId: { in: ids } } });
    await db.post.deleteMany({ where: { authorId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
}
