import { parseOr400 } from "@/features/messaging/http";
import { savedSchema } from "@/features/trip/schemas";
import { deleteSaved, getSaved, putSaved } from "@/features/trip/service";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// Saved home + trip (FR-030/031, AC21, BR-018). Student only: a visitor gets 401 and the UI asks them to
// sign up. Always the session user's own row; no route takes a user id.

// GET /api/trip/saved → { home: { lat, lng, label } | null, departmentId }
export const GET = apiRoute(async () => {
  const me = await requireStudent();
  return Response.json(await getSaved(me.id));
});

// PUT /api/trip/saved { lat, lng, label?, departmentId? } → 200 { home, departmentId }
export const PUT = apiRoute(async (request) => {
  const me = await requireStudent();
  return Response.json(await putSaved(me.id, parseOr400(savedSchema, await readJson(request))));
});

// DELETE /api/trip/saved → 204
export const DELETE = apiRoute(async () => {
  const me = await requireStudent();
  await deleteSaved(me.id);
  return new Response(null, { status: 204 });
});
