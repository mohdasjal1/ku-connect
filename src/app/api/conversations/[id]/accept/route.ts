import { pathId } from "@/features/messaging/http";
import { answerRequest } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/conversations/{id}/accept → { conversation } (FR-012, AC11). Receiver only.
export const POST = apiRoute<Ctx>(async (_request, { params }) => {
  const me = await requireStudent();
  const conversation = await answerRequest(me.id, pathId((await params).id, "Request"), "accept");
  return Response.json({ conversation });
});
