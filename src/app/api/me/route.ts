import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { apiRoute } from "@/server/route";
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