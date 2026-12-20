import { userDetail } from "@/features/admin/service";
import { pathId } from "@/features/messaging/http";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/admin/users/{id} → { user } with a 60 s signed voucher URL (FR-035, FR-004). Admin only (AC24).
export const GET = apiRoute<{ params: Promise<{ id: string }> }>(async (_request, { params }) => {
  await requireAdmin();
  return Response.json({ user: await userDetail(pathId((await params).id, "User")) });
});
