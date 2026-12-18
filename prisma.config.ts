import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Next.js keeps secrets in .env.local; Prisma 7 does not load env files itself.
// Node's built-in loader avoids a dotenv dependency. CI and Vercel set real env vars instead.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI only (migrate deploy, db seed, studio). Prisma 7 has no directUrl, so the CLI uses the
    // session pooler (port 5432). The app connects through DATABASE_URL in src/server/db.ts.
    // The direct host db.<ref>.supabase.co is IPv6-only, so it is not used (D-204).
    url: process.env.DIRECT_URL,
  },
});
