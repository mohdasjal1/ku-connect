import "server-only";
import type { SessionUser } from "@/server/auth-rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { assertWrite, loadLivePost } from "./access";
import { applyPoints, lockPost } from "./points";
import { loadLiveReply } from "./replies";
import { POINTS, voteRule, type WallRef } from "./rules";
import type { TargetInput } from "./schemas";

// Vote toggle (FR-022, AC7, BR-010) with +2 / −2 points in the same transaction (BR-019).

export type VoteTarget = { type: "post" | "reply"; id: string; postId: string; authorId: string; wall: WallRef };

/** A live post or reply (404 otherwise), with its author and wall. Used by votes and reports. */
export async function loadTarget(input: TargetInput): Promise<VoteTarget> {
  if (input.targetType === "post") {
    const post = await loadLivePost(input.targetId);
    return { type: "post", id: post.id, postId: post.id, authorId: post.authorId, wall: post };
  }
  const reply = await loadLiveReply(input.targetId);
  return { type: "reply", id: reply.id, postId: reply.postId, authorId: reply.authorId, wall: reply.post };
}

export async function toggleVote(viewer: SessionUser, input: TargetInput): Promise<{ voted: boolean; count: number }> {
  const target = await loadTarget(input);
  assertWrite(viewer, target.wall);
  if (voteRule(viewer.id, target.authorId)) throw new ApiError(422, "OWN_CONTENT", "You can't upvote your own post or reply.");

  const key = target.type === "post" ? { postId: target.id } : { replyId: target.id };
  return getDb().$transaction(async (tx) => {
    // Lock the post first, like every other points write (delete post/reply, accept): a vote can then
    // never land between a delete counting votes and its cascade removing them (points would drift).
    const post = await lockPost(tx, target.postId);
    const alive =
      post !== null &&
      post.removedAt === null &&
      (target.type === "post" ||
        (await tx.reply.count({ where: { id: target.id, removedAt: null } })) > 0);
    if (!alive) throw new ApiError(404, "NOT_FOUND", target.type === "post" ? "Post not found." : "Reply not found.");

    // Each row change is paired with its points change, so points stay 2 × votes even when taps race.
    const removed = await tx.vote.deleteMany({ where: { userId: viewer.id, ...key } });
    let voted = false;
    if (removed.count > 0) {
      await applyPoints(tx, [{ userId: target.authorId, delta: -POINTS.UPVOTE * removed.count }]);
    } else {
      // ON CONFLICT DO NOTHING: a concurrent tap that already inserted the vote is not an error.
      const added = await tx.vote.createMany({ data: [{ userId: viewer.id, ...key }], skipDuplicates: true });
      if (added.count > 0) await applyPoints(tx, [{ userId: target.authorId, delta: POINTS.UPVOTE }]);
      voted = true;
    }
    const count = await tx.vote.count({ where: key });
    return { voted, count };
  });
}
