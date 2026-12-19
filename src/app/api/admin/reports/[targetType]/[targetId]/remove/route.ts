import { removeContent } from "@/features/admin/reports";
import { targetTypeOr404, type ReportTargetParams } from "@/features/admin/report-route";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// POST /api/admin/reports/{post|reply}/{id}/remove → 204 (AC23, D-225): soft delete, hidden for everyone.
// Records REMOVE_POST / REMOVE_REPLY. Idempotent.
export const POST = apiRoute<ReportTargetParams>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const { targetType, targetId } = await params;
  await removeContent(admin.id, targetTypeOr404(targetType), targetId);
  return new Response(null, { status: 204 });
});
