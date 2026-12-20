import { randomBytes, randomUUID } from "node:crypto";
import { expect } from "vitest";
import { Session } from "../api/client";
import { adminPrisma, env, serviceClient } from "../db/helpers";

// T-18 fixtures: throwaway students (t18- emails) with private data the other students must never see:
// a voucher path, a saved home and an email. Everything is removed by cleanup().

export const db = adminPrisma();
const service = serviceClient();
const createdIds: string[] = [];

/** Marker values planted on a student; none of them may appear in another student's responses. */
export type Secrets = { email: string; voucherPath: string; homeLabel: string; lat: string; lng: string };
export type Student = { id: string; name: string; email: string; batchId: string; departmentId: string; session: Session; secrets: Secrets };

const SPECS = {
  bscs2027: { department: "Computer Science (UBIT)", code: "BSCS", intakeYear: 2027 },
  pharmd2024: { department: "Pharmacy", code: "PharmD", intakeYear: 2024 },
} as const;

export async function createStudent(name: string, batch: keyof typeof SPECS, withPrivateData = true): Promise<Student> {
  const spec = SPECS[batch];
  const row = await db.batch.findFirstOrThrow({
    where: { intakeYear: spec.intakeYear, program: { code: spec.code, department: { name: spec.department } } },
    select: { id: true, program: { select: { departmentId: true } } },
  });
  const tag = randomUUID().slice(0, 8);
  const email = `t18-${tag}@example.com`;
  const password = randomBytes(12).toString("base64url");
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  createdIds.push(data.user.id);
  await db.user.create({ data: { id: data.user.id, name, email, batchId: row.id, departmentId: row.program.departmentId } });

  const n = createdIds.length;
  const secrets: Secrets = {
    email,
    voucherPath: `vouchers/t18-private-${tag}.pdf`,
    homeLabel: `T18 PRIVATE HOME ${tag}`,
    lat: `24.98${n}${tag.slice(0, 3).replace(/\D/g, "7")}41`,
    lng: `67.12${n}${tag.slice(0, 3).replace(/\D/g, "3")}58`,
  };
  if (withPrivateData) {
    await db.voucherUpload.create({ data: { userId: data.user.id, filePath: secrets.voucherPath, mimeType: "application/pdf", sizeBytes: 1234 } });
    await db.savedHome.create({ data: { userId: data.user.id, lat: Number(secrets.lat), lng: Number(secrets.lng), label: secrets.homeLabel } });
  }
  const session = new Session();
  const res = await session.json("/api/auth/login", { email, password });
  expect(res.status, `login ${email}`).toBe(200);
  return { id: data.user.id, name, email, batchId: row.id, departmentId: row.program.departmentId, session, secrets };
}

export async function adminSession(): Promise<Session> {
  const session = new Session();
  const res = await session.json("/api/auth/login", { email: "admin@example.com", password: env("DEMO_PASSWORD_ADMIN") });
  expect(res.status, "admin login").toBe(200);
  return session;
}

export async function cleanup(): Promise<void> {
  const ids = createdIds.splice(0);
  if (ids.length) {
    await db.message.deleteMany({ where: { senderId: { in: ids } } });
    await db.conversation.deleteMany({ where: { OR: [{ userAId: { in: ids } }, { userBId: { in: ids } }] } });
    await db.block.deleteMany({ where: { OR: [{ blockerId: { in: ids } }, { blockedId: { in: ids } }] } });
    await db.report.deleteMany({ where: { reporterId: { in: ids } } });
    await db.vote.deleteMany({ where: { userId: { in: ids } } });
    await db.post.updateMany({ where: { authorId: { in: ids } }, data: { acceptedReplyId: null } });
    await db.reply.deleteMany({ where: { authorId: { in: ids } } });
    await db.post.deleteMany({ where: { authorId: { in: ids } } });
    await db.savedHome.deleteMany({ where: { userId: { in: ids } } });
    await db.voucherUpload.deleteMany({ where: { userId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    for (const id of ids) await service.auth.admin.deleteUser(id);
  }
  await db.$disconnect();
}
