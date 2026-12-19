import type { WallScopeParam } from "./schemas";

// Pure business rules for the walls (T-05). No I/O: the data-access functions load rows, call these,
// and turn a returned code into an ApiError. Unit-tested in rules.test.ts.

export type DbWallScope = "BATCH" | "DEPARTMENT" | "GENERAL";
export type WallRef = { scope: DbWallScope; scopeId: string | null };
export type WallViewer = { role: "STUDENT" | "ADMIN"; batchId: string | null; departmentId: string | null };

export function toDbScope(scope: WallScopeParam): DbWallScope {
  return scope.toUpperCase() as DbWallScope;
}

export function toParamScope(scope: DbWallScope): WallScopeParam {
  return scope.toLowerCase() as WallScopeParam;
}

/** BR-009 / AC4: own batch, own department, general. The admin reads all (permission matrix). */
export function canReadWall(viewer: WallViewer, wall: WallRef): boolean {
  if (viewer.role === "ADMIN") return true;
  switch (wall.scope) {
    case "GENERAL":
      return true;
    case "BATCH":
      return viewer.batchId !== null && viewer.batchId === wall.scopeId;
    case "DEPARTMENT":
      return viewer.departmentId !== null && viewer.departmentId === wall.scopeId;
  }
}

/** Posting, replying, voting and reporting: students only, on walls they can read (D-219: admin read-only). */
export function canWriteWall(viewer: WallViewer, wall: WallRef): boolean {
  return viewer.role === "STUDENT" && canReadWall(viewer, wall);
}

/** BR-010: no upvote on own content. */
export function voteRule(viewerId: string, authorId: string): "OWN_CONTENT" | null {
  return viewerId === authorId ? "OWN_CONTENT" : null;
}

/** BR-011: only the asker, only on a question; D-220: not the asker's own reply. */
export function acceptRule(
  viewerId: string,
  post: { authorId: string; isQuestion: boolean },
  replyAuthorId: string,
): "FORBIDDEN" | "NOT_A_QUESTION" | "OWN_CONTENT" | null {
  if (viewerId !== post.authorId) return "FORBIDDEN";
  if (!post.isQuestion) return "NOT_A_QUESTION";
  if (replyAuthorId === viewerId) return "OWN_CONTENT";
  return null;
}

/** BR-012: a question with an accepted reply can be edited, not deleted. */
export function deletePostRule(post: { acceptedReplyId: string | null }): "HAS_ACCEPTED_ANSWER" | null {
  return post.acceptedReplyId ? "HAS_ACCEPTED_ANSWER" : null;
}

/** BR-021: a reply may answer a top-level reply, not a reply to a reply. */
export function replyDepthRule(parent: { parentReplyId: string | null } | null): "MAX_DEPTH" | null {
  return parent?.parentReplyId ? "MAX_DEPTH" : null;
}

/** BR-019 (D-015 values). */
export const POINTS = { UPVOTE: 2, ACCEPTED: 10 } as const;

export type PointsDelta = { userId: string; delta: number };

function merge(entries: PointsDelta[]): PointsDelta[] {
  const totals = new Map<string, number>();
  for (const { userId, delta } of entries) totals.set(userId, (totals.get(userId) ?? 0) + delta);
  return [...totals].filter(([, delta]) => delta !== 0).map(([userId, delta]) => ({ userId, delta }));
}

/** Accept or change the accepted reply: the +10 moves from the old author to the new one. */
export function acceptPointsDelta(oldAuthorId: string | null, newAuthorId: string, sameReply: boolean): PointsDelta[] {
  if (sameReply) return [];
  const entries: PointsDelta[] = [];
  if (oldAuthorId) entries.push({ userId: oldAuthorId, delta: -POINTS.ACCEPTED });
  entries.push({ userId: newAuthorId, delta: POINTS.ACCEPTED });
  return merge(entries);
}

/** D-218: deleting content takes back what it earned (its upvotes, and the accepted bonus). */
export function deletionPointsDelta(rows: Array<{ authorId: string; votes: number; accepted: boolean }>): PointsDelta[] {
  return merge(
    rows.map((r) => ({ userId: r.authorId, delta: -(r.votes * POINTS.UPVOTE) - (r.accepted ? POINTS.ACCEPTED : 0) })),
  );
}
