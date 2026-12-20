import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseOr400 } from "@/features/messaging/http";
import { deleteAccountSchema, nameSchema } from "@/features/profile/schemas";
import { deleteAccount, rename } from "@/features/profile/service";
import { requireStudent, requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { apiRoute, readJson } from "@/server/route";
import { selfUserSelect, toSelfUser } from "@/server/serializers";

// GET /api/me → SelfUser (API_CONTRACTS §1). Only the signed-in user's own data.
// Banned while signed in (T-15, AC22): the session cookie is cleared here, so the next page load goes
// to log in, and the app shows the S02 banned message.
export const GET = apiRoute(async () => {
  let session;
  try {
    session = await requireUser();
  } catch (e) {
    if (e instanceof ApiError && e.code === "BANNED") await (await createSupabaseServerClient()).auth.signOut();
    throw e;
  }
  const user = await getDb().user.findUniqueOrThrow({ where: { id: session.id }, select: selfUserSelect });
  return Response.json(toSelfUser(user));
});

// PATCH /api/me { name } → SelfUser (FR-034, S17 "Save name").
export const PATCH = apiRoute(async (request) => {
  const me = await requireStudent();
  const { name } = parseOr400(nameSchema, await readJson(request));
  return Response.json(await rename(me.id, name));
});

// DELETE /api/me { confirm: true } → 204 (BR-023). The session cookie is cleared in the same response.
export const DELETE = apiRoute(async (request) => {
  const me = await requireStudent();
  parseOr400(deleteAccountSchema, await readJson(request));
  await deleteAccount(me.id);
  await (await createSupabaseServerClient()).auth.signOut();
  return new Response(null, { status: 204 });
});