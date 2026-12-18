import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { routeDecision } from "@/features/auth/route-access";

// Next.js 16 Proxy (replaces middleware.ts; Node.js runtime by default).
// 1. Refreshes the Supabase session cookie on every page and API request (@supabase/ssr pattern), so
//    Server Components and Route Handlers see a valid session.
// 2. Applies the coarse signed-in / signed-out redirects from the route table (route-access.ts).
// It is not the security boundary: API routes and pages re-check the user in the database.

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // CI builds and smoke-tests without Supabase secrets. Pass through: every API route still refuses
  // unauthenticated calls, so nothing protected is exposed.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it refreshes the session.
  // getClaims() verifies the JWT signature, unlike getSession().
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const role = claims?.app_metadata?.role === "ADMIN" ? "ADMIN" : "STUDENT";
  const session = claims?.sub ? { role } as const : null;

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/") || pathname.startsWith("/auth/")) return response; // APIs answer 401 themselves

  const decision = routeDecision(pathname, search, session);
  if (decision.action === "next") return response;

  const redirect = NextResponse.redirect(new URL(decision.to, request.url));
  // Keep any refreshed session cookies on the redirect.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
