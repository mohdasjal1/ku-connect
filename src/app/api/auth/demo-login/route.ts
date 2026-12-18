import { findDemoAccount } from "@/features/auth/demo";
import { demoLoginSchema } from "@/features/auth/schemas";
import { signInAndCheck } from "@/features/auth/session";
import { demoLoginEnabled, requireEnv } from "@/server/env";
import { ApiError } from "@/server/errors";
import { apiRoute, readJson } from "@/server/route";

// POST /api/auth/demo-login { demoAccountId } → 200 { user } + session (FR-006, AC3).
// Q-08: only when DEMO_LOGIN_ENABLED=true; passwords come from server env and never reach the browser.
// Q-26: the admin account also needs DEMO_LOGIN_ADMIN_ENABLED=true (see features/auth/demo.ts).
export const POST = apiRoute(async (request) => {
  if (!demoLoginEnabled()) throw new ApiError(404, "NOT_FOUND", "Not found.");

  const parsed = demoLoginSchema.safeParse(await readJson(request));
  const account = parsed.success ? findDemoAccount(parsed.data.demoAccountId) : null;
  if (!account) throw new ApiError(404, "NOT_FOUND", "That demo account is not available.");

  const password = requireEnv(account.role === "ADMIN" ? "DEMO_PASSWORD_ADMIN" : "DEMO_PASSWORD_STUDENT");
  const user = await signInAndCheck(account.email, password);
  return Response.json({ user });
});
