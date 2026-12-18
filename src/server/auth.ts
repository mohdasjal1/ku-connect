import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertAccess, type SessionUser } from "./auth-rules";
import { getDb } from "./db";

// Session helpers for API routes (step 1 of every handler, CODING_STANDARDS).
// The session comes from the Supabase Auth cookie; the role and ban state always come from our database.

const sessionUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  banned: true,
  deletedAt: true,
  batchId: true,
  departmentId: true,
} as const;

/** The signed-in user, or null. Verifies the token with Supabase Auth (getUser), not just the cookie. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return getDb().user.findUnique({ where: { id: data.user.id }, select: sessionUserSelect });
}

/** Signed-in, not banned, not deleted, any role (e.g. GET /api/me for the student and the admin shell). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  return assertAccess(user, user?.role ?? "STUDENT");
}

/** Signed-in, not banned, not deleted, role STUDENT. Throws ApiError (401/403) otherwise. */
export async function requireStudent(): Promise<SessionUser> {
  return assertAccess(await getSessionUser(), "STUDENT");
}

/** Signed-in, not banned, role ADMIN (AC24). Throws ApiError (401/403) otherwise. */
export async function requireAdmin(): Promise<SessionUser> {
  return assertAccess(await getSessionUser(), "ADMIN");
}
