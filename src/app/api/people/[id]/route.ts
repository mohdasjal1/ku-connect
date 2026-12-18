import { pathId } from "@/features/messaging/http";
import { personById } from "@/features/people/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/people/{id} → Person (request composer). 404 when missing, not a student, or blocked either way.
export const GET = apiRoute<{ params: Promise<{ id: string }> }>(async (_request, { params }) => {
  const me = await requireStudent();
  const id = pathId((await params).id, "Student");
  return Response.json(await personById(me.id, id));
});