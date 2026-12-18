import { pathId } from "@/features/messaging/http";
import { answerRequest } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/conversations/{id}/decline → 204 (FR-014). Receiver only. The sender is never told (BR-006).
export const POST = apiRoute<Ctx>(async (_request, { params }) => {
  const me = await requireStudent();
  await answerRequest(me.id, pathId((await params).id, "Request"), "decline");
  return new Response(null, { status: 204 });
});
