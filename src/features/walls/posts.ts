import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SessionUser } from "@/server/auth-rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { assertAuthor, assertRead, assertWrite, loadLivePost, postWall, resolveWall, type ResolvedWall } from "./access";
import { decodeCursor, encodeCursor } from "./cursor";
import { applyPoints, lockPost } from "./points";
import { acceptPointsDelta, acceptRule, deletePostRule, deletionPointsDelta, toParamScope, type WallRef } from "./rules";
import { escapeLike, normalizeTag, type CreatePostInput, type ListQuery, type UpdatePostInput } from "./schemas";
import {
  postRowSelect,
  replyRowSelect,
  toPost,
  toPostSummary,
  toReplyTree,
  type Post,
  type PostSummary,
  type Reply,
} from "./serialize";

// Posts: list (sort, search, tag, cursor), create, read with replies, edit, delete (API_CONTRACTS §2).

export type WallListResponse = {
  wall: {
    scope: string;
    id: string | null;
    name: string;
    memberCount: number | null;
    department: ResolvedWall["department"];
    program: ResolvedWall["program"];
  };
  items: PostSummary[];
  nextCursor: string | null;
};

const badCursor = () => new ApiError(400, "VALIDATION", "This page link has expired. Reload the wall.", { cursor: "Invalid cursor." });

export async function listPosts(
  wall: WallRef,
  query: ListQuery,
  viewerId: string,
): Promise<{ items: PostSummary[]; nextCursor: string | null }> {
  const and: Prisma.PostWhereInput[] = [{ scope: wall.scope, scopeId: wall.scopeId, removedAt: null }];
  if (query.tag) and.push({ tags: { has: query.tag } });
  // AC9: title (case-insensitive, wildcards escaped) or exact tag match.
  if (query.q) {
    and.push({ OR: [{ title: { contains: escapeLike(query.q), mode: "insensitive" } }, { tags: { has: normalizeTag(query.q) } }] });
  }

  const cursor = query.cursor === undefined ? null : decodeCursor(query.cursor);
  if (query.cursor !== undefined && (!cursor || cursor.kind !== query.sort)) throw badCursor();

  const db = getDb();
  const take = query.limit + 1;
  let rows;
  let offset = 0;
  if (query.sort === "newest") {
    if (cursor?.kind === "newest") {
      const at = new Date(cursor.createdAt);
      and.push({ OR: [{ createdAt: { lt: at } }, { createdAt: at, id: { lt: cursor.id } }] });
    }
    rows = await db.post.findMany({
      where: { AND: and },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take,
      select: postRowSelect(viewerId),
    });
  } else {
    offset = cursor?.kind === "top" ? cursor.offset : 0;
    rows = await db.post.findMany({
      where: { AND: and },
      orderBy: [{ votes: { _count: "desc" } }, { createdAt: "desc" }, { id: "desc" }],
      skip: offset,
      take,
      select: postRowSelect(viewerId),
    });
  }

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  let nextCursor: string | null = null;
  if (hasMore) {
    const last = page[page.length - 1];
    nextCursor =
      query.sort === "newest"
        ? encodeCursor({ kind: "newest", createdAt: last.createdAt.toISOString(), id: last.id })
        : encodeCursor({ kind: "top", offset: offset + page.length });
  }
  return { items: page.map((row) => toPostSummary(row, viewerId)), nextCursor };
}

export async function listWall(
  viewer: SessionUser,
  scope: string,
  scopeId: string | null,
  query: ListQuery,
): Promise<WallListResponse> {
  const wall = await resolveWall(scope, scopeId, true);
  assertRead(viewer, wall);
  const { items, nextCursor } = await listPosts(wall, query, viewer.id);
  return {
    wall: {
      scope: toParamScope(wall.scope),
      id: wall.scopeId,
      name: wall.name,
      memberCount: wall.memberCount,
      department: wall.department,
      program: wall.program,
    },
    items,
    nextCursor,
  };
}

async function readPostRow(id: string, viewerId: string) {
  return getDb().post.findUniqueOrThrow({ where: { id }, select: postRowSelect(viewerId) });
}

export async function createPost(viewer: SessionUser, input: CreatePostInput): Promise<Post> {
  const wall = await resolveWall(input.scope, input.scopeId ?? null);
  assertWrite(viewer, wall);
  const { id } = await getDb().post.create({
    data: {
      scope: wall.scope,
      scopeId: wall.scopeId,
      authorId: viewer.id,
      title: input.title,
      body: input.body,
      tags: input.tags,
      isQuestion: input.isQuestion,
    },
    select: { id: true },
  });
  const row = await readPostRow(id, viewer.id);
  return toPost(row, viewer.id, { scope: toParamScope(wall.scope), id: wall.scopeId, name: wall.name });
}

export async function getPost(viewer: SessionUser, id: string): Promise<Post & { replies: Reply[] }> {
  const live = await loadLivePost(id);
  assertRead(viewer, live);
  const db = getDb();
  const [row, replies, wall] = await Promise.all([
    readPostRow(id, viewer.id),
    db.reply.findMany({ where: { postId: id }, select: replyRowSelect(viewer.id) }),
    postWall(live),
  ]);
  return { ...toPost(row, viewer.id, wall), replies: toReplyTree(replies, viewer.id, row.acceptedReplyId) };
}

export async function updatePost(viewer: SessionUser, id: string, input: UpdatePostInput): Promise<Post> {
  const live = await loadLivePost(id);
  assertAuthor(viewer, live.authorId);
  await getDb().$transaction(async (tx) => {
    // Under the post lock, so a concurrent accept cannot leave an accepted reply on a non-question.
    const locked = await lockPost(tx, id);
    if (!locked || locked.removedAt) throw new ApiError(404, "NOT_FOUND", "Post not found.");
    if (input.isQuestion === false && locked.acceptedReplyId) {
      throw new ApiError(422, "HAS_ACCEPTED_ANSWER", "This question has an accepted answer, so it stays a question.");
    }
    await tx.post.update({
      where: { id },
      data: { title: input.title, body: input.body, tags: input.tags, isQuestion: input.isQuestion },
      select: { id: true },
    });
  });
  const [row, wall] = await Promise.all([readPostRow(id, viewer.id), postWall(live)]);
  return toPost(row, viewer.id, wall);
}

/** BR-012 (refused when answered), BR-013 (replies cascade), D-218 (earned points taken back). */
export async function deletePost(viewer: SessionUser, id: string): Promise<void> {
  const live = await loadLivePost(id);
  assertAuthor(viewer, live.authorId);
  await getDb().$transaction(async (tx) => {
    const locked = await lockPost(tx, id);
    if (!locked || locked.removedAt) throw new ApiError(404, "NOT_FOUND", "Post not found.");
    if (deletePostRule(locked)) {
      throw new ApiError(422, "HAS_ACCEPTED_ANSWER", "This question has an accepted answer, so it can't be deleted. You can still edit it.");
    }
    const earned = await tx.post.findUniqueOrThrow({
      where: { id },
      select: {
        authorId: true,
        _count: { select: { votes: true } },
        replies: { select: { authorId: true, _count: { select: { votes: true } } } },
      },
    });
    await applyPoints(
      tx,
      deletionPointsDelta([
        { authorId: earned.authorId, votes: earned._count.votes, accepted: false },
        ...earned.replies.map((r) => ({ authorId: r.authorId, votes: r._count.votes, accepted: false })),
      ]),
    );
    await tx.post.delete({ where: { id } });
  });
}

/** PUT /api/posts/{id}/accepted-reply: accept or change (BR-011, D-220); the +10 moves in one transaction. */
export async function acceptReply(viewer: SessionUser, postId: string, replyId: string): Promise<Post> {
  const live = await loadLivePost(postId);
  await getDb().$transaction(async (tx) => {
    // Everything is checked under the post lock: the post's flags, and the reply (it may be deleted mid-request).
    const locked = await lockPost(tx, postId);
    if (!locked || locked.removedAt) throw new ApiError(404, "NOT_FOUND", "Post not found.");
    const post = await tx.post.findUniqueOrThrow({ where: { id: postId }, select: { authorId: true, isQuestion: true } });
    const reply = await tx.reply.findUnique({ where: { id: replyId }, select: { postId: true, authorId: true, removedAt: true } });
    if (!reply || reply.postId !== postId || reply.removedAt) throw new ApiError(404, "NOT_FOUND", "Reply not found.");

    const refused = acceptRule(viewer.id, post, reply.authorId);
    if (refused === "FORBIDDEN") throw new ApiError(403, "FORBIDDEN", "Only the person who asked can accept a reply.");
    if (refused === "NOT_A_QUESTION") throw new ApiError(422, "NOT_A_QUESTION", "Only questions can have an accepted reply.");
    if (refused === "OWN_CONTENT") throw new ApiError(422, "OWN_CONTENT", "You can't accept your own reply.");

    const previous = locked.acceptedReplyId
      ? await tx.reply.findUnique({ where: { id: locked.acceptedReplyId }, select: { authorId: true } })
      : null;
    const same = locked.acceptedReplyId === replyId;
    if (!same) await tx.post.update({ where: { id: postId }, data: { acceptedReplyId: replyId }, select: { id: true } });
    await applyPoints(tx, acceptPointsDelta(previous?.authorId ?? null, reply.authorId, same));
  });

  const [row, wall] = await Promise.all([readPostRow(postId, viewer.id), postWall(live)]);
  return toPost(row, viewer.id, wall);
}
