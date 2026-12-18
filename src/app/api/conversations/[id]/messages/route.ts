import { parseOr400, pathId } from "@/features/messaging/http";
import { sendMessageSchema } from "@/features/messaging/schemas";
import { sendMessage } from "@/features/messaging/service";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/conversations/{id}/messages { body, clientId? } → 201 Message (+ clientId echoed).
// Accepted chats only: 422 NOT_ACCEPTED before acceptance (AC10, BR-004). Silent to a blocker (BR-007).
export const POST = apiRoute<Ctx>(async (request, { params }) => {
  const me = await requireStudent();
  const id = pathId((await params).id);
  const input = parseOr400(sendMessageSchema, await readJson(request));
  const message = await sendMessage(me.id, id, input.body);
  return Response.json({ ...message, clientId: input.clientId ?? null }, { status: 201 });
});
