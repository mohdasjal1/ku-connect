import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { apiRoute } from "@/server/route";
import { selfUserSelect, toSelfUser } from "@/server/serializers";

// GET /api/me → SelfUser (API_CONTRACTS §1). Only the signed-in user's own data.
export const GET = apiRoute(async () => {
  const session = await requireUser();
  const user = await getDb().user.findUniqueOrThrow({ where: { id: session.id }, select: selfUserSelect });
  return Response.json(toSelfUser(user));
});
