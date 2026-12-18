# Setup guide

> Nothing here has been run yet: there is no repository. Steps are a **Recommendation** based on the approved stack. Check each tool's current official docs at setup time and record exact versions in `docs/DECISIONS.md`.

## 1. Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | Current LTS (check nodejs.org) | Next.js runtime |
| npm (or pnpm, team choice; record it) | bundled | Packages |
| Git | any recent | Version control |
| A Supabase account | Free plan | Database, Auth, Storage, Realtime |
| A Vercel account | Hobby (free) | Hosting (T-20) |
| Supabase CLI | optional | Migrations, type generation |
| Playwright browsers | installed by `npx playwright install` | e2e tests (after Q-16 approval) |

Windows users: paths with spaces work in Git Bash and PowerShell if quoted.

## 2. Repository

1. A team member creates a **private** GitHub repository (e.g. `ku-connect`) and pushes the contents of this handoff folder as the first commit. (Human action; agents need explicit authorisation to push.)
2. Everyone clones it. Task T-00 then scaffolds the Next.js app in a **separate scratch folder** (the Next.js CLI refuses a non-empty folder) and moves the generated files into the repository root, keeping `docs/`, `design/`, `development/`, `tasks/` and the root files. See [`../tasks/T-00-bootstrap-repository-and-tooling.md`](../tasks/T-00-bootstrap-repository-and-tooling.md).

## 3. Supabase project (task T-02 owner)

1. Create a project in the Supabase dashboard (free plan; region closest to Pakistan available, e.g. Mumbai/Singapore; record choice).
2. **Auth → Providers → Email:** enable email + password. **Turn off "Confirm email"** (BR-001, Q-07). Set minimum password length 8.
3. **Auth → URL configuration:** site URL `http://localhost:3000` (and the Vercel URL later); add `http://localhost:3000/auth/callback**` as a redirect URL (the reset email returns there, then opens `/reset-password`; D-208). Open the reset link in the same browser that asked for it.
4. **Storage:** create bucket `vouchers`, **private**.
5. **Database → Replication / Realtime:** enable Realtime for the `Message` table only (after the migration creates it).
6. Copy keys from **Project settings → API Keys**: URL, publishable (anon) key (public), secret (service-role) key (**server only**). From the **Connect** dialog copy the **Transaction pooler** string (port 6543) for `DATABASE_URL` (add `?pgbouncer=true&connection_limit=1`) and the **Session pooler** string (port 5432) for `DIRECT_URL`. Do not use the "Direct connection" host `db.<ref>.supabase.co`: it is IPv6-only and most home networks are IPv4 (D-204).
   _As built (T-02):_ the team's project is in ap-south-1 (Mumbai). The `vouchers` bucket and the Realtime publication are created by migrations (`npm run db:migrate`), so steps 4 and 5 are not manual any more.
7. Remember: free projects **pause after 7 days without activity**. Open the dashboard before demos.

## 4. Environment variables

Copy `.env.example` to `.env.local` and fill in values. Never commit `.env.local`. Variables:

| Name | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Browser client (auth, Realtime) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Storage signed URLs, auth admin (seed, delete account) |
| `DATABASE_URL` | **server only** | Prisma (pooled) |
| `DIRECT_URL` | **server only** | Prisma migrations |
| `NEXT_PUBLIC_SITE_URL` | public | Absolute links, reset redirect |
| `NEXT_PUBLIC_CLASSES_START_DATE` | public, optional | Home countdown (Q-05) |
| `NEXT_PUBLIC_USE_MOCKS` | public, dev only | Use labelled mocks before APIs exist |
| `DEMO_LOGIN_ENABLED` | server | One-click demo sign-in (Q-08) |
| `DEMO_LOGIN_ADMIN_ENABLED` | server | Also offer one-click Admin sign-in; only on a demo-only project (Q-26, D-209) |
| `DEMO_PASSWORD_STUDENT`, `DEMO_PASSWORD_ADMIN` | **server only** | Seed and demo-login |

Share real values with teammates through a private channel (not the repo, not chat logs that are public).

## 5. First run (after T-00 and T-02)

```bash
npm ci                      # also runs `prisma generate` (postinstall)
npm run db:migrate          # prisma migrate deploy: tables, RLS, vouchers bucket, Realtime
npm run db:seed             # structure data + demo accounts incl. admin (passwords from env); safe to re-run
npm run dev                 # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, and `npm run test:db` (live-database RLS/storage/seed tests; needs `.env.local`, not run in CI). `npm run test:api` runs the live auth API tests over HTTP: start the app first (`npm run build && npm run start`) with `DEMO_LOGIN_ENABLED=true`; they create and remove their own test students.

**New migrations (T-02 workflow, D-204):** edit `prisma/schema.prisma`, then generate SQL against the current migrations and apply it:
```bash
npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script -o prisma/migrations/<timestamp>_<name>/migration.sql
npm run db:migrate
```
Every new table needs `enable row level security` in the same migration; `tests/db/rls.test.ts` fails otherwise. Never edit an applied migration.

## 6. Deploy (T-20, needs team authorisation)

Import the repo in Vercel, set the same environment variables (server-only ones without `NEXT_PUBLIC_`), set the build command to run `prisma migrate deploy` before `next build` (Recommendation), deploy, then update Supabase Auth site URL and redirect URLs to the Vercel domain.

## 7. Troubleshooting

| Symptom | Likely cause |
|---|---|
| Signup returns "Email not confirmed" | "Confirm email" still on in Supabase Auth |
| All queries fail after a week | Supabase project paused; restore from dashboard |
| Realtime messages never arrive | Table not in Realtime publication, or RLS select policy missing |
| Prisma migrate hangs | Using pooled URL for migrations; use `DIRECT_URL` |
| Reset email not received | Built-in email rate limit; wait or configure SMTP (Q-07) |
