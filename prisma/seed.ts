// Seed: structure data, demo accounts (including the admin) and sample wall content.
// Idempotent: safe to run again (`npm run db:seed`). Passwords come from env only (Q-08).
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PrismaClient } from "../src/generated/prisma/client";
import { poolConfigFromUrl } from "../src/server/db-config";
import { DEMO_ACCOUNTS, type DemoAccount } from "../src/server/demo-accounts";
import { INTAKE_YEARS, SAMPLE_POSTS, SAMPLE_REPLIES, STRUCTURE } from "./seed-data";
import { seedTrip } from "./seed/trip";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} (see .env.example)`);
  return v;
}

const prisma = new PrismaClient({ adapter: new PrismaPg(poolConfigFromUrl(env("DATABASE_URL"))) });
const supabase = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function seedStructure() {
  for (const f of STRUCTURE) {
    const faculty = await prisma.faculty.upsert({ where: { name: f.faculty }, update: {}, create: { name: f.faculty } });
    for (const d of f.departments) {
      const department = await prisma.department.upsert({
        where: { name: d.name },
        update: { shortName: d.shortName, facultyId: faculty.id },
        create: { name: d.name, shortName: d.shortName, facultyId: faculty.id },
      });
      for (const p of d.programs) {
        const program = await prisma.program.upsert({
          where: { departmentId_code: { departmentId: department.id, code: p.code } },
          update: { name: p.name },
          create: { departmentId: department.id, name: p.name, code: p.code },
        });
        // One round trip per program; existing (programId, intakeYear) pairs are skipped.
        await prisma.batch.createMany({
          data: INTAKE_YEARS.map((intakeYear) => ({ programId: program.id, intakeYear })),
          skipDuplicates: true,
        });
      }
    }
  }
}

/** Map of lower-cased email → Supabase Auth user id, loaded once per seed run. */
async function loadAuthUserIds(client: SupabaseClient): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Listing auth users failed: ${error.message}`);
    for (const u of data.users) if (u.email) ids.set(u.email.toLowerCase(), u.id);
    if (data.users.length < 200) return ids;
  }
}

/** Create the Supabase Auth user, or reset its password to the env value if it exists. */
async function upsertAuthUser(account: DemoAccount, password: string, authIds: Map<string, string>): Promise<string> {
  const existing = authIds.get(account.email.toLowerCase());
  if (existing) {
    const { error } = await supabase.auth.admin.updateUserById(existing, {
      password,
      email_confirm: true,
      app_metadata: { role: account.role },
    });
    if (error) throw new Error(`Updating ${account.email} failed: ${error.message}`);
    return existing;
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email: account.email,
    password,
    email_confirm: true,
    user_metadata: { name: account.name },
    // Read by src/proxy.ts for role redirects only; the users table stays the authority (D-209).
    app_metadata: { role: account.role },
  });
  if (error || !data.user) throw new Error(`Creating ${account.email} failed: ${error?.message}`);
  return data.user.id;
}

async function seedDemoAccounts(): Promise<Map<string, { id: string; batchId: string | null; departmentId: string | null }>> {
  const studentPassword = env("DEMO_PASSWORD_STUDENT");
  const adminPassword = env("DEMO_PASSWORD_ADMIN");
  if (studentPassword.length < 8 || adminPassword.length < 8) throw new Error("Demo passwords must be at least 8 characters");

  const authIds = await loadAuthUserIds(supabase);
  const byKey = new Map<string, { id: string; batchId: string | null; departmentId: string | null }>();
  for (const account of DEMO_ACCOUNTS) {
    let batchId: string | null = null;
    let departmentId: string | null = null;
    if (account.role === "STUDENT") {
      const batch = await prisma.batch.findFirst({
        where: { intakeYear: account.intakeYear, program: { code: account.programCode, department: { name: account.department } } },
        select: { id: true, program: { select: { departmentId: true } } },
      });
      if (!batch) throw new Error(`No seeded batch for ${account.email}`);
      batchId = batch.id;
      departmentId = batch.program.departmentId;
    }

    const id = await upsertAuthUser(account, account.role === "ADMIN" ? adminPassword : studentPassword, authIds);
    await prisma.user.upsert({
      where: { id },
      update: { name: account.name, email: account.email, role: account.role, batchId, departmentId, banned: false, deletedAt: null },
      create: { id, name: account.name, email: account.email, role: account.role, batchId, departmentId },
    });
    byKey.set(account.key, { id, batchId, departmentId });
    console.log(`  ${account.role.padEnd(7)} ${account.email}`);
  }
  return byKey;
}

async function seedSampleContent(users: Map<string, { id: string; batchId: string | null; departmentId: string | null }>) {
  for (const p of SAMPLE_POSTS) {
    const author = users.get(p.author);
    if (!author) throw new Error(`Unknown sample author ${p.author}`);
    const scopeId = p.scope === "BATCH" ? author.batchId : p.scope === "DEPARTMENT" ? author.departmentId : null;
    const data = { scope: p.scope, scopeId, authorId: author.id, title: p.title, body: p.body, tags: [...p.tags], isQuestion: p.isQuestion };
    await prisma.post.upsert({ where: { id: p.id }, update: data, create: { id: p.id, ...data } });
  }
  for (const r of SAMPLE_REPLIES) {
    const author = users.get(r.author);
    if (!author) throw new Error(`Unknown sample author ${r.author}`);
    const data = { postId: r.postId, authorId: author.id, body: r.body };
    await prisma.reply.upsert({ where: { id: r.id }, update: data, create: { id: r.id, ...data } });
  }
}

async function main() {
  console.log("Seeding structure…");
  await seedStructure();
  console.log("Seeding trip planner data (T-10)…");
  const trip = await seedTrip(prisma);
  console.log(`  ${trip.stops.length} stops, ${trip.routes.length} routes, ${trip.walks.length} walks, ${trip.areas.length} areas`);
  console.log(`  ${trip.skipped.length} draft items left out (pending survey):`);
  for (const s of trip.skipped) console.log(`    ${s}`);
  console.log("Seeding demo accounts…");
  const users = await seedDemoAccounts();
  console.log("Seeding sample wall content (MOCK)…");
  await seedSampleContent(users);
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
