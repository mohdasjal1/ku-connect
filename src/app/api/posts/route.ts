import { parseOrThrow } from "@/features/walls/http";
import { createPost } from "@/features/walls/posts";
import { createPostSchema } from "@/features/walls/schemas";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// POST /api/posts { scope, scopeId, title, body, tags, isQuestion } → 201 Post (API_CONTRACTS §2; FR-020, AC5).
// Errors: 400 VALIDATION, 403 FORBIDDEN (admin, D-219) / NO_ACCESS (not the student's wall), 404 (unknown wall).
export const POST = apiRoute(async (request) => {
  const viewer = await requireStudent();
  const input = parseOrThrow(createPostSchema, await readJson(request));
  return Response.json(await createPost(viewer, input), { status: 201 });
});
