import { parseOrThrow } from "@/features/walls/http";
import { deleteReply, updateReply } from "@/features/walls/replies";
import { replySchema } from "@/features/walls/schemas";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

type Ctx = RouteContext<"/api/replies/[id]">;
const editSchema = replySchema.pick({ body: true });

// PATCH /api/replies/{id} { body } → Reply. Author only (403 FORBIDDEN); 404 unknown or removed.
export const PATCH = apiRoute<Ctx>(async (request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  const { body } = parseOrThrow(editSchema, await readJson(request));
  return Response.json(await updateReply(viewer, id, body));
});

// DELETE /api/replies/{id} → 204. Author only. Replies to it are deleted too; earned points taken back (D-218).
export const DELETE = apiRoute<Ctx>(async (_request, ctx) => {
  const viewer = await requireStudent();
  const { id } = await ctx.params;
  await deleteReply(viewer, id);
  return new Response(null, { status: 204 });
});
