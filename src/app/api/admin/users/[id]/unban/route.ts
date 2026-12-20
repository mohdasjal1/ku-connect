import { setBanned } from "@/features/admin/service";
import { pathId } from "@/features/messaging/http";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// POST /api/admin/users/{id}/unban → { status } (FR-035, BR-015, AC22). Records a ModerationAction. Idempotent.
export const POST = apiRoute<{ params: Promise<{ id: string }> }>(async (_request, { params }) => {
  const admin = await requireAdmin();
  return Response.json(await setBanned(admin.id, pathId((await params).id, "User"), false));
});
