import { pathId } from "@/features/messaging/http";
import { unblock } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

type Ctx = { params: Promise<{ userId: string }> };

// DELETE /api/blocks/{userId} → 204 (FR-034). Idempotent.
export const DELETE = apiRoute<Ctx>(async (_request, { params }) => {
  const me = await requireStudent();
  await unblock(me.id, pathId((await params).userId, "Student"));
  return new Response(null, { status: 204 });
});
