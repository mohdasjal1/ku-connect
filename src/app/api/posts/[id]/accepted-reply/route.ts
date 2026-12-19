import { parseOrThrow } from "@/features/walls/http";
import { acceptReply } from "@/features/walls/posts";
import { acceptSchema } from "@/features/walls/schemas";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// PUT /api/posts/{id}/accepted-reply { replyId } → Post (API_CONTRACTS §2; FR-023, AC8, BR-011).
// Accept or change. Errors: 400, 403 FORBIDDEN (not the asker, or admin), 404, 422 NOT_A_QUESTION / OWN_CONTENT.
export const PUT = apiRoute<RouteContext<"/api/posts/[id]/accepted-reply">>(async (request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  const { replyId } = parseOrThrow(acceptSchema, await readJson(request));
  return Response.json(await acceptReply(viewer, id, replyId));
});
