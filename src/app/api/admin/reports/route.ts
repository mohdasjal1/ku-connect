import { adminReportsQuerySchema } from "@/features/admin/schemas";
import { listReports } from "@/features/admin/reports";
import { parseOr400, query } from "@/features/messaging/http";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/admin/reports?status=open|resolved → { items, openCount } (S21, FR-036, D-225). Admin only (AC24).
export const GET = apiRoute(async (request) => {
  await requireAdmin();
  return Response.json(await listReports(parseOr400(adminReportsQuerySchema, query(request)).status));
});
