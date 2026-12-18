import { parseOr400, query } from "@/features/messaging/http";
import { membersQuerySchema } from "@/features/people/schemas";
import { batchMembers } from "@/features/people/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/batch/members?q&cursor&limit → { items: Person[], total, nextCursor, batch } (S07, FR-010, AC14).
export const GET = apiRoute(async (request) => {
  const me = await requireStudent();
  return Response.json(await batchMembers(me, parseOr400(membersQuerySchema, query(request))));
});