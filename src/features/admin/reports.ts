import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { isUuid, postWall } from "@/features/walls/access";
import { applyPoints, lockPost } from "@/features/walls/points";
import { deletionPointsDelta, type WallRef } from "@/features/walls/rules";
import type { PostWall } from "@/features/walls/serialize";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { batchLabel } from "@/server/serializers";
import { excerptOf, groupReports, type ReportGroup, type ReportTab } from "./report-rules";
import type { ReportTargetType } from "./schemas";
import type { AdminReportsResponse, ReportItem } from "./types";

// T-16 admin reports queue (S21, FR-036, BR-014, AC23, D-225). Every caller has passed requireAdmin().

export const QUEUE_LIMIT = 50;
/** Reports read per request. One admin, a small app: far more than the queue will ever hold. */
const SCAN_LIMIT = 5000;
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

const authorSelect = {
  id: true,
  name: true,
  banned: true,
  department: { select: { id: true, name: true, shortName: true } },
  batch: { select: { id: true, intakeYear: true, program: { select: { code: true } } } },
} as const satisfies Prisma.UserSelect;

type AuthorSource = Prisma.UserGetPayload<{ select: typeof authorSelect }>;

function toAuthor(u: AuthorSource): ReportItem["author"] {
  return {
    id: u.id,
    name: u.name,
    department: u.department ? { id: u.department.id, name: u.department.name, shortName: u.department.shortName } : null,
    batch: u.batch ? { id: u.batch.id, label: batchLabel(u.batch) } : null,
    status: u.banned ? "banned" : "active",
  };
}

type Content = { postId: string; wall: WallRef; excerpt: string; author: ReportItem["author"]; createdAt: Date };

async function loadContent(groups: ReportGroup[]): Promise<Map<string, Content>> {
  const postIds = groups.filter((g) => g.targetType === "post").map((g) => g.targetId);
  const replyIds = groups.filter((g) => g.targetType === "reply").map((g) => g.targetId);
  const db = getDb();
  const [posts, replies] = await Promise.all([
    postIds.length
      ? db.post.findMany({
          where: { id: { in: postIds } },
          select: { id: true, title: true, body: true, scope: true, scopeId: true, createdAt: true, author: { select: authorSelect } },
        })
      : [],
    replyIds.length
      ? db.reply.findMany({
          where: { id: { in: replyIds } },
          select: { id: true, body: true, postId: true, createdAt: true, author: { select: authorSelect }, post: { select: { scope: true, scopeId: true } } },
        })
      : [],
  ]);
  const content = new Map<string, Content>();
  for (const p of posts) {
    content.set(`post:${p.id}`, { postId: p.id, wall: { scope: p.scope, scopeId: p.scopeId }, excerpt: excerptOf(p), author: toAuthor(p.author), createdAt: p.createdAt });
  }
  for (const r of replies) {
    content.set(`reply:${r.id}`, { postId: r.postId, wall: r.post, excerpt: excerptOf(r), author: toAuthor(r.author), createdAt: r.createdAt });
  }
  return content;
}

/** GET /api/admin/reports: one item per reported post or reply (see groupReports for counts and order). */
export async function listReports(tab: ReportTab): Promise<AdminReportsResponse> {
  const rows = await getDb().report.findMany({
    select: { status: true, postId: true, replyId: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: SCAN_LIMIT,
  });
  const openCount = groupReports(rows, "open").length;
  const groups = groupReports(rows, tab).slice(0, QUEUE_LIMIT);
  const content = await loadContent(groups);

  const walls = new Map<string, Promise<PostWall>>();
  const wallOf = (w: WallRef) => {
    const key = `${w.scope}:${w.scopeId ?? ""}`;
    if (!walls.has(key)) walls.set(key, postWall(w));
    return walls.get(key) as Promise<PostWall>;
  };

  const items: ReportItem[] = [];
  for (const g of groups) {
    const c = content.get(`${g.targetType}:${g.targetId}`);
    if (!c) continue; // deleted by its author between the two reads (its reports cascade away)
    items.push({
      targetType: g.targetType,
      targetId: g.targetId,
      postId: c.postId,
      wall: await wallOf(c.wall),
      excerpt: c.excerpt,
      author: c.author,
      count: g.count,
      createdAt: c.createdAt.toISOString(),
      lastReportedAt: g.lastReportedAt.toISOString(),
      status: g.status,
    });
  }
  return { items, openCount };
}

const notFound = (type: ReportTargetType) => new ApiError(404, "NOT_FOUND", type === "post" ? "Post not found." : "Reply not found.");

/**
 * Remove content (AC23): soft delete, hidden from everyone. Under the post lock, like every points write
 * (D-218): takes back what the hidden content earned, clears a removed accepted answer, closes the open
 * reports on everything it hides as REMOVED, records REMOVE_POST / REMOVE_REPLY. Removing again does nothing.
 */
export async function removeContent(adminId: string, type: ReportTargetType, id: string): Promise<void> {
  if (!isUuid(id)) throw notFound(type);
  const db = getDb();
  const postId =
    type === "post" ? id : (await db.reply.findUnique({ where: { id }, select: { postId: true } }))?.postId;
  if (!postId) throw notFound(type);

  await db.$transaction(async (tx) => {
    const post = await lockPost(tx, postId);
    if (!post) throw notFound(type);
    if (post.removedAt) return; // already hidden (and its reports closed) with its post
    const now = new Date();

    if (type === "post") {
      const replies = await tx.reply.findMany({
        where: { postId, removedAt: null },
        select: { id: true, authorId: true, _count: { select: { votes: true } } },
      });
      const postVotes = await tx.vote.count({ where: { postId } });
      await applyPoints(
        tx,
        deletionPointsDelta([
          { authorId: post.authorId, votes: postVotes, accepted: false },
          ...replies.map((r) => ({ authorId: r.authorId, votes: r._count.votes, accepted: r.id === post.acceptedReplyId })),
        ]),
      );
      await tx.post.update({ where: { id: postId }, data: { removedAt: now }, select: { id: true } });
      await tx.report.updateMany({ where: { status: "OPEN", OR: [{ postId }, { reply: { postId } }] }, data: { status: "REMOVED" } });
      await tx.moderationAction.create({ data: { adminId, action: "REMOVE_POST", targetType: "POST", targetId: postId } });
      return;
    }

    const reply = await tx.reply.findUnique({ where: { id }, select: { removedAt: true } });
    if (!reply) throw notFound(type);
    if (reply.removedAt) return;
    // The reply and its children (two levels at most, BR-021) go together, like a delete (BR-013).
    const rows = await tx.reply.findMany({
      where: { removedAt: null, OR: [{ id }, { parentReplyId: id }] },
      select: { id: true, authorId: true, _count: { select: { votes: true } } },
    });
    const hidden = rows.map((r) => r.id);
    await applyPoints(
      tx,
      deletionPointsDelta(rows.map((r) => ({ authorId: r.authorId, votes: r._count.votes, accepted: r.id === post.acceptedReplyId }))),
    );
    await tx.reply.updateMany({ where: { id: { in: hidden } }, data: { removedAt: now } });
    if (post.acceptedReplyId && hidden.includes(post.acceptedReplyId)) {
      await tx.post.update({ where: { id: postId }, data: { acceptedReplyId: null }, select: { id: true } });
    }
    await tx.report.updateMany({ where: { status: "OPEN", replyId: { in: hidden } }, data: { status: "REMOVED" } });
    await tx.moderationAction.create({ data: { adminId, action: "REMOVE_REPLY", targetType: "REPLY", targetId: id } });
  }, TX_OPTIONS);
}

/** Dismiss (FR-036): the item's open reports become DISMISSED; the content stays. Nothing open → nothing recorded. */
export async function dismissReports(adminId: string, type: ReportTargetType, id: string): Promise<void> {
  if (!isUuid(id)) throw notFound(type);
  const db = getDb();
  const exists = type === "post" ? await db.post.count({ where: { id } }) : await db.reply.count({ where: { id } });
  if (!exists) throw notFound(type);
  const key = type === "post" ? { postId: id } : { replyId: id };
  await db.$transaction(async (tx) => {
    const { count } = await tx.report.updateMany({ where: { status: "OPEN", ...key }, data: { status: "DISMISSED" } });
    if (count > 0) {
      await tx.moderationAction.create({ data: { adminId, action: "DISMISS_REPORT", targetType: type === "post" ? "POST" : "REPLY", targetId: id } });
    }
  }, TX_OPTIONS);
}
