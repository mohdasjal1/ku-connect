import { wallListResponse } from "@/features/walls/http";
import { apiRoute } from "@/server/route";

// GET /api/walls/{batch|department}/{scopeId}/posts (API_CONTRACTS §2; FR-009, FR-019, FR-024, AC4, AC9).
// Errors: 401, 403 NO_ACCESS (another batch or department), 404 (unknown wall), 400 (query).
export const GET = apiRoute<RouteContext<"/api/walls/[scope]/[scopeId]/posts">>(async (request, ctx) => {
  const { scope, scopeId } = await ctx.params;
  return wallListResponse(request, scope, scopeId);
});
