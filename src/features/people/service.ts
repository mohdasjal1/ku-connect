import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { relationFor } from "@/features/messaging/rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { batchLabel, publicUserSelect, toPublicUser } from "@/server/serializers";
import type { BatchInfo, BatchMembersResponse, PeopleResponse, Person } from "./types";
import type { PeopleQuery } from "./schemas";

// People lists (T-07): Discover search (S13), batch members (S07) and one person (request composer).
// BR-003: rows are built with toPublicUser only. BR-007 / AC14: anyone blocked in either direction
// is filtered out in the query, so they never reach the response.

/** Active students someone may see: not banned, not deleted, not an admin, no block either way with me. */
function visibleTo(meId: string): Prisma.UserWhereInput {
  return {
    role: "STUDENT",
    banned: false,
    deletedAt: null,
    blocksMade: { none: { blockedId: meId } },
    blocksReceived: { none: { blockerId: meId } },
  };
}

const nameContains = (q?: string): Prisma.UserWhereInput => (q ? { name: { contains: q, mode: "insensitive" } } : {});

/** Attach relation + conversationId with one query for all the rows on the page. */
async function withRelations(meId: string, rows: Prisma.UserGetPayload<{ select: typeof publicUserSelect }>[]): Promise<Person[]> {
  const others = rows.map((r) => r.id).filter((id) => id !== meId);
  const conversations = others.length
    ? await getDb().conversation.findMany({
        where: { OR: [{ userAId: meId, userBId: { in: others } }, { userBId: meId, userAId: { in: others } }] },
        select: { id: true, userAId: true, userBId: true, requesterId: true, status: true, declinedAt: true },
      })
    : [];
  const byOther = new Map(conversations.map((c) => [c.userAId === meId ? c.userBId : c.userAId, c]));
  const now = new Date();
  return rows.map((row) => {
    const c = byOther.get(row.id) ?? null;
    const relation = relationFor({
      meId,
      otherId: row.id,
      otherAvailable: true,
      iBlocked: false,
      theyBlocked: false,
      conversation: c && { id: c.id, requesterId: c.requesterId, status: c.status, declinedAt: c.declinedAt },
      now,
    });
    const pub = toPublicUser(row);
    return { ...pub, id: row.id, relation, conversationId: c?.id ?? null };
  });
}

async function page(meId: string, where: Prisma.UserWhereInput, cursor: string | undefined, limit: number): Promise<PeopleResponse> {
  const db = getDb();
  const skip = cursor ? Number(cursor) : 0;
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, select: publicUserSelect, orderBy: [{ name: "asc" }, { id: "asc" }], skip, take: limit }),
  ]);
  const next = skip + rows.length;
  return { items: await withRelations(meId, rows), total, nextCursor: next < total ? String(next) : null };
}

/** GET /api/people: Discover. Never includes the viewer. */
export function searchPeople(meId: string, q: PeopleQuery): Promise<PeopleResponse> {
  const where: Prisma.UserWhereInput = {
    AND: [
      visibleTo(meId),
      { id: { not: meId } },
      nameContains(q.q),
      q.departmentId ? { departmentId: q.departmentId } : {},
      q.year ? { batch: { intakeYear: q.year } } : {},
    ],
  };
  return page(meId, where, q.cursor, q.limit);
}

/** GET /api/batch/members: the viewer's own batch, A to Z, including the viewer ("self"). */
export async function batchMembers(me: { id: string; batchId: string | null }, q: { q?: string; cursor?: string; limit: number }): Promise<BatchMembersResponse> {
  if (!me.batchId) return { items: [], total: 0, nextCursor: null, batch: null };
  const db = getDb();
  const [batch, memberCount] = await Promise.all([
    db.batch.findUniqueOrThrow({
      where: { id: me.batchId },
      select: { id: true, intakeYear: true, program: { select: { name: true, code: true, department: { select: { name: true, shortName: true } } } } },
    }),
    db.user.count({ where: { batchId: me.batchId, role: "STUDENT", banned: false, deletedAt: null } }),
  ]);
  const info: BatchInfo = {
    id: batch.id,
    label: batchLabel(batch),
    code: batch.program.code,
    intakeYear: batch.intakeYear,
    programName: batch.program.name,
    departmentName: batch.program.department.name,
    departmentShortName: batch.program.department.shortName,
    memberCount,
  };
  const where: Prisma.UserWhereInput = { AND: [{ OR: [visibleTo(me.id), { id: me.id }] }, { batchId: me.batchId }, nameContains(q.q)] };
  return { ...(await page(me.id, where, q.cursor, q.limit)), batch: info };
}

/** GET /api/people/{id}: one student for the request composer. Blocked either way → 404, like a missing row. */
export async function personById(meId: string, id: string): Promise<Person> {
  const row = await getDb().user.findFirst({ where: { AND: [{ id }, id === meId ? { id: meId } : visibleTo(meId)] }, select: publicUserSelect });
  if (!row) throw new ApiError(404, "NOT_FOUND", "This student isn't available.");
  const [person] = await withRelations(meId, [row]);
  return person;
}
