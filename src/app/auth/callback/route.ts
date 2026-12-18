import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/features/auth/login-rules";
import { apiRoute } from "@/server/route";

// GET /auth/callback?code=…&next=/reset-password (Proposed in API_CONTRACTS §1, T-03).
// Exchanges the code from the password-reset email for a recovery session, then opens S24.
// An expired or reused link goes to S24 with ?error=expired, which shows "This link has expired".
export const GET = apiRoute(async (request) => {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  // safeNextPath blocks open redirects; /reset-password is the only expected target here.
  const next = url.searchParams.get("next") === "/reset-password" ? "/reset-password" : (safeNextPath(url.searchParams.get("next")) ?? "/home");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/reset-password?error=expired", url.origin));
});
