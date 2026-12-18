import { parseOr400, pathId, query } from "@/features/messaging/http";
import { messagesQuerySchema } from "@/features/messaging/schemas";
import { conversationWithMessages } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/conversations/{id}?before=<ISO>&limit=30 → { conversation, messages (oldest first), nextBefore }.
// Participants only; anyone else gets 404 (FR-013, S12).
export const GET = apiRoute<Ctx>(async (request, { params }) => {
  const me = await requireStudent();
  const id = pathId((await params).id);
  const q = parseOr400(messagesQuerySchema, query(request));
  return Response.json(await conversationWithMessages(me.id, id, q.before ? new Date(q.before) : undefined, q.limit));
});
