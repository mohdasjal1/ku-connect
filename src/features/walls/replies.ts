import "server-only";
import type { SessionUser } from "@/server/auth-rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { assertAuthor, assertWrite, isUuid, loadLivePost } from "./access";
import { applyPoints, lockPost } from "./points";
import { deletionPointsDelta, replyDepthRule, type WallRef } from "./rules";
import type { ReplyInput } from "./schemas";
import { replyRowSelect, toReply, type Reply } from "./serialize";

// Replies: create (two levels, BR-021 / AC6), edit and delete by the author (FR-020, API_CONTRACTS §2).

const replyNotFound = () => new ApiError(404, "NOT_FOUND", "Reply not found.");

export type LiveReply = {
  id: string;
  postId: string;
  authorId: string;
  acceptedReplyId: string | null;
  post: WallRef; // the wall the reply lives on (via its post)
};

/** A reply that exists, is not removed, and whose post is not removed. */
export async function loadLiveReply(id: string): Promise<LiveReply> {
  if (!isUuid(id)) throw replyNotFound();
  const reply = await getDb().reply.findUnique({
    where: { id },
    select: {
      id: true,
      postId: true,
      authorId: true,
      removedAt: true,
      post: { select: { removedAt: true, acceptedReplyId: true, scope: true, scopeId: true } },
    },
  });
  // `post` is typed required, but Prisma reads the relation separately: a post deleted in between comes back null.
  if (!reply || !reply.post || reply.removedAt || reply.post.removedAt) throw replyNotFound();
  return {
    id: reply.id,
    postId: reply.postId,
    authorId: reply.authorId,
    acceptedReplyId: reply.post.acceptedReplyId,
    post: { scope: reply.post.scope, scopeId: reply.post.scopeId },
  };
}

async function readReply(id: string, viewerId: string, acceptedReplyId: string | null): Promise<Reply> {
  const row = await getDb().reply.findUniqueOrThrow({ where: { id }, select: replyRowSelect(viewerId) });
  return toReply(row, viewerId, acceptedReplyId);
}

export async function createReply(viewer: SessionUser, postId: string, input: ReplyInput): Promise<Reply> {
  const post = await loadLivePost(postId);
  assertWrite(viewer, post);
  const db = getDb();
  if (input.parentReplyId) {
    const parent = await db.reply.findUnique({
      where: { id: input.parentReplyId },
      select: { postId: true, parentReplyId: true, removedAt: true },
    });
    if (!parent || parent.postId !== postId || parent.removedAt) throw replyNotFound();
    if (replyDepthRule(parent)) throw new ApiError(422, "MAX_DEPTH", "Replies go two levels deep at most.");
  }
  const { id } = await db.reply.create({
    data: { postId, authorId: viewer.id, body: input.body, parentReplyId: input.parentReplyId ?? null },
    select: { id: true },
  });
  return readReply(id, viewer.id, post.acceptedReplyId);
}

export async function updateReply(viewer: SessionUser, id: string, body: string): Promise<Reply> {
  const reply = await loadLiveReply(id);
  assertAuthor(viewer, reply.authorId);
  await getDb().reply.update({ where: { id }, data: { body }, select: { id: true } });
  return readReply(id, viewer.id, reply.acceptedReplyId);
}

/** Children cascade; the reply's (and its children's) upvotes and the accepted bonus are taken back (D-218). */
export async function deleteReply(viewer: SessionUser, id: string): Promise<void> {
  const reply = await loadLiveReply(id);
  assertAuthor(viewer, reply.authorId);
  await getDb().$transaction(async (tx) => {
    const post = await lockPost(tx, reply.postId);
    if (!post) throw replyNotFound();
    const rows = await tx.reply.findMany({
      where: { OR: [{ id }, { parentReplyId: id }] },
      select: { id: true, authorId: true, _count: { select: { votes: true } } },
    });
    await applyPoints(
      tx,
      deletionPointsDelta(rows.map((r) => ({ authorId: r.authorId, votes: r._count.votes, accepted: r.id === post.acceptedReplyId }))),
    );
    await tx.reply.delete({ where: { id } }); // Post.acceptedReplyId is SET NULL by the FK
  });
}
