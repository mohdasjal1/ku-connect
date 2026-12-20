import { parseOr400 } from "@/features/messaging/http";
import { programChangeSchema } from "@/features/profile/schemas";
import { changeProgram } from "@/features/profile/service";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// POST /api/me/program-change { departmentId, programId, intakeYear } → SelfUser (BR-002, once).
// 400 VALIDATION (no such batch, or the current one), 422 PROGRAM_LOCKED (already changed).
export const POST = apiRoute(async (request) => {
  const me = await requireStudent();
  const input = parseOr400(programChangeSchema, await readJson(request));
  return Response.json(await changeProgram(me.id, input));
});
