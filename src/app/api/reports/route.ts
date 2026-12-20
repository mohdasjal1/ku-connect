import { parseOrThrow } from "@/features/walls/http";
import { reportContent } from "@/features/walls/reports";
import { reportSchema } from "@/features/walls/schemas";
import { requireStudent } from "@/server/auth";
import { apiRoute, readJson } from "@/server/route";

// POST /api/reports { targetType: "post" | "reply", targetId } → 201 { reported: true } (API_CONTRACTS §2; FR-025).
// Errors: 400, 403 FORBIDDEN (admin) / NO_ACCESS, 404, 409 ALREADY_REPORTED (BR-014, Q-13), 422 OWN_CONTENT.
export const POST = apiRoute(async (request) => {
  const viewer = await requireStudent();
  const input = parseOrThrow(reportSchema, await readJson(request));
  await reportContent(viewer, input);
  return Response.json({ reported: true }, { status: 201 });
});
