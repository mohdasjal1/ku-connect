import { pendingRequestCount } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute } from "@/server/route";

// GET /api/conversations/unread-count → { pendingRequests } (FR-038: badge on the Messages icon).
export const GET = apiRoute(async () => {
  const me = await requireStudent();
  return Response.json({ pendingRequests: await pendingRequestCount(me.id) });
});
