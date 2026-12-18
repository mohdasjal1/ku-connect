import "server-only";

// Server-only environment access. Reading lazily (not at import time) keeps `next build` working
// without secrets and gives a clear error naming the missing variable at runtime.
// Never prefix these with NEXT_PUBLIC_ (CODING_STANDARDS "Security").

type ServerEnvName = "SUPABASE_SERVICE_ROLE_KEY" | "DATABASE_URL" | "DEMO_PASSWORD_STUDENT" | "DEMO_PASSWORD_ADMIN";
type PublicEnvName = "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY" | "NEXT_PUBLIC_SITE_URL";

export function requireEnv(name: ServerEnvName | PublicEnvName): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example and development/SETUP_GUIDE.md §4.`);
  return value;
}

export function demoLoginEnabled(): boolean {
  return process.env.DEMO_LOGIN_ENABLED === "true";
}
