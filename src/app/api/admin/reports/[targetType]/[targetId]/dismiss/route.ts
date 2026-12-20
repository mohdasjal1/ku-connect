import { dismissReports } from "@/features/admin/reports";
import { targetTypeOr404, type ReportTargetParams } from "@/features/admin/report-route";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// POST /api/admin/reports/{post|reply}/{id}/dismiss → 204 (FR-036, D-225): open reports → DISMISSED; content stays.
export const POST = apiRoute<ReportTargetParams>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const { targetType, targetId } = await params;
  await dismissReports(admin.id, targetTypeOr404(targetType), targetId);
  return new Response(null, { status: 204 });
});
