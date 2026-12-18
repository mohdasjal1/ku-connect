import { parseOr400, query } from "@/features/messaging/http";
import { createRequestSchema, inboxQuerySchema } from "@/features/messaging/schemas";
import { inbox, sendRequest } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// GET /api/conversations?tab=chats|requests&cursor&limit → { items, nextCursor, requestCount } (FR-012, S11)
export const GET = apiRoute(async (request) => {
  const me = await requireStudent();
  const q = parseOr400(inboxQuerySchema, query(request));
  return Response.json(await inbox(me.id, q.tab, q.cursor, q.limit));
});

// POST /api/conversations { toUserId, body } → 201 { conversation } new request (AC10, AC15, BR-007 silent),
// 200 { conversation } when it accepts their pending request (BR-005). 409/422 per rules.ts.
export const POST = apiRoute(async (request) => {
  const me = await requireStudent();
  const input = parseOr400(createRequestSchema, await readJson(request));
  const { status, conversation } = await sendRequest(me.id, input.toUserId, input.body);
  return Response.json({ conversation }, { status });
});
