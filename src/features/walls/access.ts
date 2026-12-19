import "server-only";
import type { SessionUser } from "@/server/auth-rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { batchLabel } from "@/server/serializers";
import { canReadWall, toParamScope, type DbWallScope, type WallRef } from "./rules";
import { WALL_SCOPES } from "./schemas";
import type { PostWall } from "./serialize";

// Loading and authorising walls and posts: step 3 of every walls route (CODING_STANDARDS).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Postgres rejects a non-UUID for a uuid column with an error (500); check first and answer 404/400. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export type ResolvedWall = WallRef & {
  name: string;
  memberCount: number | null; // only counted for list headers (S06 "43 members")
  department: { id: string; name: string; shortName: string } | null;
  program: { name: string } | null;
};

const wallNotFound = () => new ApiError(404, "NOT_FOUND", "Wall not found.");

const activeStudents = { role: "STUDENT", banned: false, deletedAt: null } as const;

/** `/api/walls/{scope}/{scopeId?}`: unknown scope, a missing/extra/non-UUID id or an unknown wall → 404. */
export async function resolveWall(scope: string, scopeId: string | null, withMemberCount = false): Promise<ResolvedWall> {
  if (!(WALL_SCOPES as readonly string[]).includes(scope)) throw wallNotFound();
  const db = getDb();
  if (scope === "general") {
    if (scopeId !== null) throw wallNotFound();
    const memberCount = withMemberCount ? await db.user.count({ where: activeStudents }) : null;
    return { scope: "GENERAL", scopeId: null, name: "General", memberCount, department: null, program: null };
  }
  if (scopeId === null || !isUuid(scopeId)) throw wallNotFound();

  if (scope === "batch") {
    const batch = await db.batch.findUnique({
      where: { id: scopeId },
      select: {
        intakeYear: true,
        program: { select: { name: true, code: true, department: { select: { id: true, name: true, shortName: true } } } },
      },
    });
    if (!batch) throw wallNotFound();
    const memberCount = withMemberCount ? await db.user.count({ where: { ...activeStudents, batchId: scopeId } }) : null;
    return {
      scope: "BATCH",
      scopeId,
      name: batchLabel(batch),
      memberCount,
      department: batch.program.department,
      program: { name: batch.program.name },
    };
  }

  const department = await db.department.findUnique({ where: { id: scopeId }, select: { id: true, name: true, shortName: true } });
  if (!department) throw wallNotFound();
  const memberCount = withMemberCount
    ? await db.user.count({ where: { ...activeStudents, departmentId: scopeId } })
    : null;
  return { scope: "DEPARTMENT", scopeId, name: department.name, memberCount, department, program: null };
}

/** The short wall label a post carries (S08 breadcrumb "Walls / Computer Science"). */
export async function postWall(wall: WallRef): Promise<PostWall> {
  const scope = toParamScope(wall.scope);
  if (wall.scope === "GENERAL" || !wall.scopeId) return { scope, id: null, name: "General" };
  const db = getDb();
  if (wall.scope === "BATCH") {
    const batch = await db.batch.findUniqueOrThrow({
      where: { id: wall.scopeId },
      select: { intakeYear: true, program: { select: { code: true } } },
    });
    return { scope, id: wall.scopeId, name: batchLabel(batch) };
  }
  const department = await db.department.findUniqueOrThrow({ where: { id: wall.scopeId }, select: { name: true } });
  return { scope, id: wall.scopeId, name: department.name };
}

/** BR-009 / AC4. */
export function assertRead(viewer: SessionUser, wall: WallRef): void {
  if (!canReadWall(viewer, wall)) throw new ApiError(403, "NO_ACCESS", "You don't have access to this wall.");
}

/** Students on walls they can read; the admin is read-only (D-219). */
export function assertWrite(viewer: SessionUser, wall: WallRef): void {
  if (viewer.role !== "STUDENT") throw new ApiError(403, "FORBIDDEN", "You don't have access to this.");
  assertRead(viewer, wall);
}

export function assertAuthor(viewer: SessionUser, authorId: string): void {
  if (viewer.id !== authorId) throw new ApiError(403, "FORBIDDEN", "Only the author can change this.");
}

export type LivePost = {
  id: string;
  scope: DbWallScope;
  scopeId: string | null;
  authorId: string;
  isQuestion: boolean;
  acceptedReplyId: string | null;
};

/** A post that exists and is not removed by the admin. Removed posts get their own message (S08 "Post removed"). */
export async function loadLivePost(id: string): Promise<LivePost> {
  if (!isUuid(id)) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  const post = await getDb().post.findUnique({
    where: { id },
    select: { id: true, scope: true, scopeId: true, authorId: true, isQuestion: true, acceptedReplyId: true, removedAt: true },
  });
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  if (post.removedAt) throw new ApiError(404, "NOT_FOUND", "This post was removed.");
  return {
    id: post.id,
    scope: post.scope,
    scopeId: post.scopeId,
    authorId: post.authorId,
    isQuestion: post.isQuestion,
    acceptedReplyId: post.acceptedReplyId,
  };
}
