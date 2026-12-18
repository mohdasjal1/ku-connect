import { fieldErrors, loginSchema } from "@/features/auth/schemas";
import { signInAndCheck } from "@/features/auth/session";
import { ApiError } from "@/server/errors";
import { apiRoute, readJson } from "@/server/route";

// POST /api/auth/login { email, password } → 200 { user: SelfUser } + session cookie.
// Errors: 400 VALIDATION, 401 INVALID_CREDENTIALS, 403 BANNED (S02, FR-005, AC22).
export const POST = apiRoute(async (request) => {
  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) throw new ApiError(400, "VALIDATION", "Enter your email and password.", fieldErrors(parsed.error));
  const user = await signInAndCheck(parsed.data.email, parsed.data.password);
  return Response.json({ user });
});
