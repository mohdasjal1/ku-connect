import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fieldErrors, resetPasswordSchema } from "@/features/auth/schemas";
import { ApiError } from "@/server/errors";
import { apiRoute, readJson } from "@/server/route";

// POST /api/auth/reset-password { password, confirm } → 204 (S24, FR-007).
// Needs the recovery session that /auth/callback created from the email link. Afterwards the user is
// signed out and logs in with the new password ("Password changed. Log in with your new password.").
export const POST = apiRoute(async (request) => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new ApiError(401, "UNAUTHENTICATED", "This link has expired. Request a new one.");

  const parsed = resetPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) throw new ApiError(400, "VALIDATION", "Check the highlighted fields.", fieldErrors(parsed.error));

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    // e.g. same as the old password, or a weak password rejected by Supabase
    throw new ApiError(400, "VALIDATION", "Choose a different password.", { password: error.message });
  }
  await supabase.auth.signOut();
  return new Response(null, { status: 204 });
});
