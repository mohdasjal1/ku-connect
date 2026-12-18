import { PrismaPg } from "@prisma/adapter-pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PrismaClient } from "@/generated/prisma/client";
import { poolConfigFromUrl } from "@/server/db-config";

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}; the DB tests need .env.local`);
  return v;
}

/** Server-side Prisma (bypasses RLS) for test setup and cleanup. */
export function adminPrisma(): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg(poolConfigFromUrl(env("DATABASE_URL"))) });
}

/** A browser-equivalent client: publishable/anon key, no session. */
export function anonClient(): SupabaseClient {
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** A browser-equivalent client signed in as a seeded demo student. */
export async function signedInClient(email: string): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password: env("DEMO_PASSWORD_STUDENT") });
  if (error) throw new Error(`Sign-in as ${email} failed: ${error.message}`);
  return client;
}

/** Service-role client (server only in the app). */
export function serviceClient(): SupabaseClient {
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
