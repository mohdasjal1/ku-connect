import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { VOUCHER_BUCKET } from "@/features/auth/signup-deps";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { batchLabel } from "@/server/serializers";
import type { AdminUsersQuery } from "./schemas";
import type { AdminUserDetail, AdminUserRow, AdminUsersResponse } from "./types";

// T-15 admin users (FR-035, FR-004, BR-015, AC22). Every caller has passed requireAdmin().
// Lists students only (never the admin), and never deleted accounts (BR-023: nothing to moderate).
// Home location is never selected (BR-018: the admin cannot see it either).

export const VOUCHER_URL_SECONDS = 60;
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

const rowSelect = {
  id: true,
  name: true,
  email: true,
  banned: true,
  createdAt: true,
  department: { select: { id: true, name: true, shortName: true } },
  batch: { select: { id: true, intakeYear: true, program: { select: { code: true } } } },
} as const satisfies Prisma.UserSelect;

type RowSource = Prisma.UserGetPayload<{ select: typeof rowSelect }>;

const openReports = { some: { status: "OPEN" } } as const satisfies Prisma.ReportListRelationFilter;

/** Students that can be moderated: not the admin, not deleted. */
const moderatable = { role: "STUDENT", deletedAt: null } as const satisfies Prisma.UserWhereInput;

function toRow(u: RowSource, reportCount: number): AdminUserRow {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    department: u.department ? { id: u.department.id, name: u.department.name, shortName: u.department.shortName } : null,
    batch: u.batch ? { id: u.batch.id, label: batchLabel(u.batch) } : null,
    createdAt: u.createdAt.toISOString(),
    status: u.banned ? "banned" : "active",
    reportCount,
  };
}

/** Open reports per author, split by posts and replies, for the given users (one query each). */
async function reportCounts(userIds: string[]) {
  const counts = new Map<string, { posts: number; replies: number }>();
  if (userIds.length === 0) return counts;
  const db = getDb();
  const [onPosts, onReplies] = await Promise.all([
    db.report.findMany({ where: { status: "OPEN", post: { authorId: { in: userIds } } }, select: { post: { select: { authorId: true } } } }),
    db.report.findMany({ where: { status: "OPEN", reply: { authorId: { in: userIds } } }, select: { reply: { select: { authorId: true } } } }),
  ]);
  const bump = (id: string | undefined, key: "posts" | "replies") => {
    if (!id) return;
    const c = counts.get(id) ?? { posts: 0, replies: 0 };
    c[key] += 1;
    counts.set(id, c);
  };
  onPosts.forEach((r) => bump(r.post?.authorId, "posts"));
  onReplies.forEach((r) => bump(r.reply?.authorId, "replies"));
  return counts;
}

export async function listUsers(query: AdminUsersQuery): Promise<AdminUsersResponse> {
  const where: Prisma.UserWhereInput = { ...moderatable };
  if (query.q) where.OR = [{ name: { contains: query.q, mode: "insensitive" } }, { email: { contains: query.q, mode: "insensitive" } }];
  if (query.status === "active") where.banned = false;
  if (query.status === "banned") where.banned = true;
  if (query.status === "reported") where.AND = [{ OR: [{ posts: { some: { reports: openReports } } }, { replies: { some: { reports: openReports } } }] }];

  const skip = query.cursor ? Number(query.cursor) : 0;
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    // Newest first: the admin mostly checks people who just joined.
    db.user.findMany({ where, select: rowSelect, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: query.limit }),
  ]);
  const counts = await reportCounts(rows.map((r) => r.id));
  const items = rows.map((r) => {
    const c = counts.get(r.id);
    return toRow(r, c ? c.posts + c.replies : 0);
  });
  const next = skip + rows.length;
  return { items, total, nextCursor: next < total ? String(next) : null };
}

async function findModeratable(id: string) {
  const user = await getDb().user.findFirst({
    where: { id, ...moderatable },
    select: { ...rowSelect, voucher: { select: { filePath: true, mimeType: true } } },
  });
  if (!user) throw new ApiError(404, "NOT_FOUND", "User not found.");
  return user;
}

export async function userDetail(id: string): Promise<AdminUserDetail> {
  const user = await findModeratable(id);
  const [counts, ban] = await Promise.all([
    reportCounts([id]),
    user.banned
      ? getDb().moderationAction.findFirst({ where: { action: "BAN", targetType: "USER", targetId: id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } })
      : null,
  ]);
  const c = counts.get(id) ?? { posts: 0, replies: 0 };

  let voucher: AdminUserDetail["voucher"] = null;
  if (user.voucher) {
    // Private bucket: a short-lived signed URL, created per view (FR-004).
    const { data, error } = await createSupabaseAdminClient().storage.from(VOUCHER_BUCKET).createSignedUrl(user.voucher.filePath, VOUCHER_URL_SECONDS);
    if (error) console.error("[admin] voucher signed URL failed:", error.name);
    voucher = { url: error ? null : data.signedUrl, mimeType: user.voucher.mimeType };
  }

  return { ...toRow(user, c.posts + c.replies), reports: c, bannedAt: ban ? ban.createdAt.toISOString() : null, voucher };
}

/**
 * Ban or unban (BR-015, AC22). Idempotent: repeating does nothing and records nothing.
 * The ban takes effect at once: every API route re-reads `banned` (requireStudent), login refuses it,
 * and their content shows as "Removed user" (toPublicUser).
 */
export async function setBanned(adminId: string, id: string, banned: boolean): Promise<{ status: "active" | "banned" }> {
  await getDb().$transaction(async (tx) => {
    const user = await tx.user.findFirst({ where: { id, ...moderatable }, select: { banned: true } });
    if (!user) throw new ApiError(404, "NOT_FOUND", "User not found.");
    if (user.banned === banned) return;
    await tx.user.update({ where: { id }, data: { banned } });
    await tx.moderationAction.create({ data: { adminId, action: banned ? "BAN" : "UNBAN", targetType: "USER", targetId: id } });
  }, TX_OPTIONS);
  return { status: banned ? "banned" : "active" };
}
