import { adminUsersQuerySchema } from "@/features/admin/schemas";
import { listUsers } from "@/features/admin/service";
import { parseOr400, query } from "@/features/messaging/http";
import { requireAdmin } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/admin/users?q=&status=active|banned|reported&cursor=&limit= (S20, FR-035). Admin only (AC24).
export const GET = apiRoute(async (request) => {
  await requireAdmin();
  return Response.json(await listUsers(parseOr400(adminUsersQuerySchema, query(request))));
});
