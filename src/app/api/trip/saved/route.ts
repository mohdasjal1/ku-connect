import { removeSavedHome, savedHome } from "@/features/profile/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/trip/saved → { home: { lat, lng, label } | null, departmentId } (owner only, BR-018).
// DELETE /api/trip/saved → 204 (idempotent). Saving (PUT) comes with the trip planner (T-11/T-12).
export const GET = apiRoute(async () => {
  const me = await requireStudent();
  return Response.json(await savedHome(me.id));
});

export const DELETE = apiRoute(async () => {
  const me = await requireStudent();
  await removeSavedHome(me.id);
  return new Response(null, { status: 204 });
});
