import { homePathFor } from "./login-rules";

// Coarse page routing used by src/proxy.ts (docs/USER_ROLES_AND_PERMISSIONS.md "Route access").
// It only decides signed-in vs signed-out redirects. It is NOT the security boundary: every API route
// and protected page re-checks the user in the database (banned, deleted, role) via src/server/auth.ts.

export type RouteDecision = { action: "next" } | { action: "redirect"; to: string };

const AUTH_PAGES = new Set(["/", "/login", "/signup", "/forgot-password"]);

const PROTECTED_PREFIXES = ["/home", "/batch", "/walls", "/posts", "/messages", "/discover", "/profile", "/more", "/soon", "/admin"];

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

export function routeDecision(pathname: string, search: string, session: { role: "STUDENT" | "ADMIN" } | null): RouteDecision {
  if (AUTH_PAGES.has(pathname)) {
    return session ? { action: "redirect", to: homePathFor(session.role) } : { action: "next" };
  }
  if (!session && PROTECTED_PREFIXES.some((p) => isUnder(pathname, p))) {
    return { action: "redirect", to: `/login?next=${encodeURIComponent(pathname + search)}` };
  }
  return { action: "next" };
}
