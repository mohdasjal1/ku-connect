import { parseOr400 } from "@/features/messaging/http";
import { blockSchema } from "@/features/messaging/schemas";
import { block, blockedUsers } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// GET /api/blocks → { items: PublicUser[] } people I blocked (FR-034, S17).
export const GET = apiRoute(async () => {
  const me = await requireStudent();
  return Response.json({ items: await blockedUsers(me.id) });
});

// POST /api/blocks { userId } → 201 (FR-015, AC14). Silent: the blocked student is not told.
export const POST = apiRoute(async (request) => {
  const me = await requireStudent();
  const { userId } = parseOr400(blockSchema, await readJson(request));
  await block(me.id, userId);
  return new Response(null, { status: 201 });
});
