import { parseOrThrow } from "@/features/walls/http";
import { voteSchema } from "@/features/walls/schemas";
import { toggleVote } from "@/features/walls/votes";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// PUT /api/votes { targetType: "post" | "reply", targetId } → { voted, count } (API_CONTRACTS §2; FR-022, AC7).
// Toggle: a second call removes the vote. Errors: 400, 403 FORBIDDEN (admin) / NO_ACCESS, 404, 422 OWN_CONTENT.
export const PUT = apiRoute(async (request) => {
  const viewer = await requireStudent();
  const input = parseOrThrow(voteSchema, await readJson(request));
  return Response.json(await toggleVote(viewer, input));
});
