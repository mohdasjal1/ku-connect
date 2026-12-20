import { parseOrThrow } from "@/features/walls/http";
import { createReply } from "@/features/walls/replies";
import { replySchema } from "@/features/walls/schemas";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// POST /api/posts/{id}/replies { body, parentReplyId? } → 201 Reply (API_CONTRACTS §2; FR-021, AC6).
// Errors: 400 VALIDATION, 403 FORBIDDEN (admin) / NO_ACCESS, 404 (post or parent reply), 422 MAX_DEPTH.
export const POST = apiRoute<RouteContext<"/api/posts/[id]/replies">>(async (request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  const input = parseOrThrow(replySchema, await readJson(request));
  return Response.json(await createReply(viewer, id, input), { status: 201 });
});
