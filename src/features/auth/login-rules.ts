// Pure login decisions, shared by the login and demo-login routes and the proxy. No I/O here.

export type LoginOutcome = { ok: true } | { ok: false; status: 401 | 403; code: "INVALID_CREDENTIALS" | "BANNED" };

/** After Supabase accepted the password: may this app user sign in? */
export function loginOutcome(user: { banned: boolean; deletedAt: Date | null } | null): LoginOutcome {
  // Missing or deleted accounts get the same answer as a wrong password: no account enumeration (S02).
  if (!user || user.deletedAt) return { ok: false, status: 401, code: "INVALID_CREDENTIALS" };
  if (user.banned) return { ok: false, status: 403, code: "BANNED" }; // BR-015, AC22
  return { ok: true };
}

/** Where each role lands after login (docs/USER_ROLES_AND_PERMISSIONS.md route table). */
export function homePathFor(role: "STUDENT" | "ADMIN"): string {
  return role === "ADMIN" ? "/admin/users" : "/home";
}

const AUTH_PAGES = ["/login", "/signup", "/forgot-password", "/reset-password"];

/** Accept only same-site relative paths for ?next=, to prevent open redirects. */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  const path = next.split(/[?#]/)[0];
  if (AUTH_PAGES.includes(path)) return null;
  return next;
}
