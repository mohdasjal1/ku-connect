import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { publicUserSelect, toPublicUser, type PublicUser, type PublicUserSource } from "@/server/serializers";
import type { DbWallScope } from "./rules";
import type { WallScopeParam } from "./schemas";

// Response shapes for the walls API (API_CONTRACTS §2). Built from explicit allow-lists:
// authors only as PublicUser + points (BR-003, BR-020). Never spread a database row into a response.

export type WallAuthor = PublicUser & { points: number };
export type WallAuthorSource = PublicUserSource & { points: number };

export type PostSummary = {
  id: string;
  title: string;
  bodyPreview: string;
  tags: string[];
  isQuestion: boolean;
  answered: boolean;
  author: WallAuthor;
  voteCount: number;
  viewerVoted: boolean;
  isOwn: boolean;
  replyCount: number;
  createdAt: string;
  reportedByViewer: boolean;
};

export type PostWall = { scope: WallScopeParam; id: string | null; name: string };

export type Post = Omit<PostSummary, "bodyPreview"> & {
  body: string;
  wall: PostWall;
  acceptedReplyId: string | null;
  updatedAt: string;
};

export type Reply = {
  id: string;
  body: string;
  author: WallAuthor;
  voteCount: number;
  viewerVoted: boolean;
  isOwn: boolean;
  isAccepted: boolean;
  reportedByViewer: boolean;
  parentReplyId: string | null;
  children: Reply[];
  createdAt: string;
};

export const authorSelect = { ...publicUserSelect, points: true } as const;

/** Everything toPostSummary / toPost read, with the viewer's own vote and report (0 or 1 row each). */
export function postRowSelect(viewerId: string) {
  return {
    id: true,
    scope: true,
    scopeId: true,
    authorId: true,
    title: true,
    body: true,
    tags: true,
    isQuestion: true,
    acceptedReplyId: true,
    createdAt: true,
    updatedAt: true,
    author: { select: authorSelect },
    _count: { select: { votes: true, replies: { where: { removedAt: null } } } },
    votes: { where: { userId: viewerId }, select: { id: true } },
    reports: { where: { reporterId: viewerId }, select: { id: true } },
  } satisfies Prisma.PostSelect;
}

export function replyRowSelect(viewerId: string) {
  return {
    id: true,
    parentReplyId: true,
    authorId: true,
    body: true,
    removedAt: true,
    createdAt: true,
    author: { select: authorSelect },
    _count: { select: { votes: true } },
    votes: { where: { userId: viewerId }, select: { id: true } },
    reports: { where: { reporterId: viewerId }, select: { id: true } },
  } satisfies Prisma.ReplySelect;
}

type Flags = { votes: { id: string }[]; reports: { id: string }[] };

export type PostRow = Flags & {
  id: string;
  scope: DbWallScope;
  scopeId: string | null;
  authorId: string;
  title: string;
  body: string;
  tags: string[];
  isQuestion: boolean;
  acceptedReplyId: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: WallAuthorSource;
  _count: { votes: number; replies: number };
};

export type ReplyRow = Flags & {
  id: string;
  parentReplyId: string | null;
  authorId: string;
  body: string;
  removedAt: Date | null;
  createdAt: Date;
  author: WallAuthorSource;
  _count: { votes: number };
};

const PREVIEW_LENGTH = 200;

export function bodyPreview(body: string): string {
  return body.length > PREVIEW_LENGTH ? body.slice(0, PREVIEW_LENGTH) + "…" : body;
}

/** Removed users (banned or deleted) keep no identity, so no points either. */
export function toWallAuthor(user: WallAuthorSource): WallAuthor {
  const pub = toPublicUser(user);
  return { ...pub, points: pub.id === null ? 0 : user.points };
}

export function toPostSummary(row: PostRow, viewerId: string): PostSummary {
  return {
    id: row.id,
    title: row.title,
    bodyPreview: bodyPreview(row.body),
    tags: [...row.tags],
    isQuestion: row.isQuestion,
    answered: row.acceptedReplyId !== null,
    author: toWallAuthor(row.author),
    voteCount: row._count.votes,
    viewerVoted: row.votes.length > 0,
    isOwn: row.authorId === viewerId,
    replyCount: row._count.replies,
    createdAt: row.createdAt.toISOString(),
    reportedByViewer: row.reports.length > 0,
  };
}

export function toPost(row: PostRow, viewerId: string, wall: PostWall): Post {
  const { bodyPreview: _preview, ...summary } = toPostSummary(row, viewerId);
  void _preview;
  return {
    ...summary,
    body: row.body,
    wall: { scope: wall.scope, id: wall.id, name: wall.name },
    acceptedReplyId: row.acceptedReplyId,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toReply(row: ReplyRow, viewerId: string, acceptedReplyId: string | null): Reply {
  return {
    id: row.id,
    body: row.body,
    author: toWallAuthor(row.author),
    voteCount: row._count.votes,
    viewerVoted: row.votes.length > 0,
    isOwn: row.authorId === viewerId,
    isAccepted: row.id === acceptedReplyId,
    reportedByViewer: row.reports.length > 0,
    parentReplyId: row.parentReplyId,
    children: [],
    createdAt: row.createdAt.toISOString(),
  };
}

/** Two levels (BR-021), oldest first at both levels. Removed replies vanish with their children. */
export function toReplyTree(rows: ReplyRow[], viewerId: string, acceptedReplyId: string | null): Reply[] {
  const byAge = [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id));
  const top = new Map<string, Reply>();
  for (const row of byAge) {
    if (row.parentReplyId === null && row.removedAt === null) top.set(row.id, toReply(row, viewerId, acceptedReplyId));
  }
  for (const row of byAge) {
    if (row.parentReplyId === null || row.removedAt !== null) continue;
    top.get(row.parentReplyId)?.children.push(toReply(row, viewerId, acceptedReplyId));
  }
  return [...top.values()];
}

