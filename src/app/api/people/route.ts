import { parseOr400, query } from "@/features/messaging/http";
import { peopleQuerySchema } from "@/features/people/schemas";
import { searchPeople } from "@/features/people/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/people?q&departmentId&year&cursor&limit → { items: Person[], total, nextCursor } (S13, FR-018, AC14).
export const GET = apiRoute(async (request) => {
  const me = await requireStudent();
  return Response.json(await searchPeople(me.id, parseOr400(peopleQuerySchema, query(request))));
});