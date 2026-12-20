import { parseOrThrow } from "@/features/walls/http";
import { deletePost, getPost, updatePost } from "@/features/walls/posts";
import { updatePostSchema } from "@/features/walls/schemas";
import { requireStudent, requireUser } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

type Ctx = RouteContext<"/api/posts/[id]">;

// GET /api/posts/{id} → Post & { replies } (FR-021). Student with wall access, or the admin (read-all).
// 404 for an unknown or malformed id; a removed post is 404 "This post was removed." (S08 state).
export const GET = apiRoute<Ctx>(async (_request, ctx) => {
  const viewer = await requireUser();
  const { id } = await ctx.params;
  return Response.json(await getPost(viewer, id));
});

// PATCH /api/posts/{id} { title?, body?, tags?, isQuestion? } → Post. Author only (403 FORBIDDEN).
// The wall cannot change (Q-06e). 422 HAS_ACCEPTED_ANSWER when un-flagging an answered question.
export const PATCH = apiRoute<Ctx>(async (request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  const input = parseOrThrow(updatePostSchema, await readJson(request));
  return Response.json(await updatePost(viewer, id, input));
});

// DELETE /api/posts/{id} → 204. Author only. 422 HAS_ACCEPTED_ANSWER (BR-012); replies cascade (BR-013).
export const DELETE = apiRoute<Ctx>(async (_request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  await deletePost(viewer, id);
  return new Response(null, { status: 204 });
});
