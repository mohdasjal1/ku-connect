import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fieldErrors, forgotPasswordSchema } from "@/features/auth/schemas";
import { requireEnv } from "@/server/env";
import { ApiError } from "@/server/errors";
import { apiRoute, readJson } from "@/server/route";

// POST /api/auth/forgot-password { email } → 202 always (S04, FR-007): never reveals whether the email
// has an account. The link returns to /auth/callback, which opens /reset-password (S24).
// Uses the PKCE flow: the link works in the same browser that asked for it (documented in D-208).
export const POST = apiRoute(async (request) => {
  const parsed = forgotPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    throw new ApiError(400, "VALIDATION", "Enter a full email address, like name@gmail.com.", fieldErrors(parsed.error));
  }

  const supabase = await createSupabaseServerClient();
  const redirectTo = new URL("/auth/callback?next=/reset-password", requireEnv("NEXT_PUBLIC_SITE_URL")).toString();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });

  // Free plan email limit (Q-07): a rate limit says nothing about whether the account exists.
  if (error?.status === 429) {
    throw new ApiError(429, "RULE", "Too many reset emails right now. Please try again in a few minutes.");
  }
  return new Response(null, { status: 202 });
});
