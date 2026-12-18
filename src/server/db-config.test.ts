import { expect, test } from "vitest";
import { poolConfigFromUrl } from "./db-config";

test("strips Prisma-only parameters and maps connection_limit to pool size", () => {
  const cfg = poolConfigFromUrl("postgresql://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1");
  expect(cfg.connectionString).toBe("postgresql://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres");
  expect(cfg.max).toBe(1);
  expect(cfg.ssl).toEqual({ rejectUnauthorized: false });
});

test("defaults the pool size when no limit is given", () => {
  expect(poolConfigFromUrl("postgresql://u:p@h:5432/db").max).toBe(5);
});
