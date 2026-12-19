import { wallListResponse } from "@/features/walls/http";
import { apiRoute } from "@/server/route";

// GET /api/walls/general/posts?sort=&q=&tag=&cursor=&limit= (API_CONTRACTS §2; FR-019, FR-024, AC9).
// Any other scope without an id is 404. The batch and department walls live in [scopeId]/posts.
export const GET = apiRoute<RouteContext<"/api/walls/[scope]/posts">>(async (request, ctx) => {
  const { scope } = await ctx.params;
  return wallListResponse(request, scope, null);
});
