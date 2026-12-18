import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { selfUserSelect, toSelfUser, type SelfUser } from "@/server/serializers";
import { loginOutcome } from "./login-rules";

// S02 copy. One generic message for every credential failure (no account enumeration).
export const INVALID_CREDENTIALS_MESSAGE = "That email and password don't match. Check for typos, or reset your password.";
export const BANNED_MESSAGE = "This account has been suspended.";

/**
 * Sign in with Supabase Auth (sets the session cookies), then apply our own rules from the database.
 * A banned or deleted user is signed straight out again, so no session cookie survives (BR-015, AC22).
 */
export async function signInAndCheck(email: string, password: string): Promise<SelfUser> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new ApiError(401, "INVALID_CREDENTIALS", INVALID_CREDENTIALS_MESSAGE);

  const user = await getDb().user.findUnique({
    where: { id: data.user.id },
    select: { ...selfUserSelect, banned: true, deletedAt: true },
  });
  const outcome = loginOutcome(user);
  if (!outcome.ok || !user) {
    await supabase.auth.signOut();
    if (outcome.ok === false && outcome.code === "BANNED") throw new ApiError(403, "BANNED", BANNED_MESSAGE);
    throw new ApiError(401, "INVALID_CREDENTIALS", INVALID_CREDENTIALS_MESSAGE);
  }
  return toSelfUser(user);
}
