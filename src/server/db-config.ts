import type { PoolConfig } from "pg";

// Shared by the app (src/server/db.ts) and scripts (prisma/seed.ts), so no "server-only" import here.
// DATABASE_URL carries Prisma-style parameters (pgbouncer, connection_limit) that the pg driver does
// not understand; translate them. Supabase poolers require TLS. Their certificate is signed by
// Supabase's own CA, so verification is relaxed (traffic is still encrypted) (D-204).
export function poolConfigFromUrl(url: string): PoolConfig {
  const u = new URL(url);
  const limit = Number(u.searchParams.get("connection_limit") ?? "") || undefined;
  for (const key of ["pgbouncer", "connection_limit", "sslmode", "schema"]) u.searchParams.delete(key);
  return {
    connectionString: u.toString(),
    max: limit ?? 5,
    ssl: { rejectUnauthorized: false },
  };
}
