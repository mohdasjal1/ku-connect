import { visibleDemoAccounts } from "@/features/auth/demo";
import { getDb } from "@/server/db";
import { demoLoginEnabled } from "@/server/env";
import { ApiError } from "@/server/errors";
import { apiRoute } from "@/server/route";
import { publicUserSelect, toPublicUser } from "@/server/serializers";

// GET /api/auth/demo-accounts → { items: [{ id, name, department, batch, tag }] } for the S02 panel.
// 404 when demo login is off, so the login page hides the panel. Only public fields (BR-003).
export const GET = apiRoute(async () => {
  if (!demoLoginEnabled()) throw new ApiError(404, "NOT_FOUND", "Not found.");

  const accounts = visibleDemoAccounts();
  const users = await getDb().user.findMany({
    where: { email: { in: accounts.map((a) => a.email) } },
    select: { ...publicUserSelect, email: true },
  });

  const items = accounts.flatMap((a) => {
    const user = users.find((u) => u.email === a.email);
    if (!user) return []; // not seeded yet: hide rather than offer a broken button
    const pub = toPublicUser(user);
    return [{ id: a.key, name: pub.name, department: pub.department?.shortName ?? null, batch: pub.batch?.label ?? null, tag: a.tag }];
  });
  return Response.json({ items });
});
