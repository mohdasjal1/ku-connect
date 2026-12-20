import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { PointsDelta } from "./rules";

// Transaction helpers for points (BR-019, D-218). Every points change runs in the same transaction
// as the write that causes it; increments are atomic, so concurrent votes cannot lose an update.

export type Tx = Prisma.TransactionClient;

export async function applyPoints(tx: Tx, deltas: PointsDelta[]): Promise<void> {
  for (const { userId, delta } of deltas) {
    await tx.user.update({ where: { id: userId }, data: { points: { increment: delta } } });
  }
}

/**
 * Lock the post row for the rest of the transaction (SELECT … FOR UPDATE), so accept, change-accept and
 * delete on one post run one after another. Returns null when the post no longer exists.
 */
export async function lockPost(
  tx: Tx,
  postId: string,
): Promise<{ authorId: string; acceptedReplyId: string | null; removedAt: Date | null } | null> {
  const rows = await tx.$queryRaw<{ author_id: string; accepted_reply_id: string | null; removed_at: Date | null }[]>`
    select author_id, accepted_reply_id, removed_at from posts where id = ${postId}::uuid for update`;
  const row = rows[0];
  return row ? { authorId: row.author_id, acceptedReplyId: row.accepted_reply_id, removedAt: row.removed_at } : null;
}
