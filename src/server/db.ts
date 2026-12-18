import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { requireEnv } from "./env";
import { poolConfigFromUrl } from "./db-config";

// Prisma client singleton (Prisma 7 + pg driver adapter). The app connects through DATABASE_URL
// (Supabase transaction pooler, port 6543). Reused across hot reloads in development.

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const adapter = new PrismaPg(poolConfigFromUrl(requireEnv("DATABASE_URL")));
  return new PrismaClient({ adapter });
}

export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createClient();
  return globalForPrisma.prisma;
}
