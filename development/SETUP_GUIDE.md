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
3. **Auth → URL configuration:** site URL `http://localhost:3000` (and the Vercel URL later); add `/reset-password` as a redirect URL.
4. **Storage:** create bucket `vouchers`, **private**.
5. **Database → Replication / Realtime:** enable Realtime for the `Message` table only (after the migration creates it).
6. Copy keys from **Project settings → API**: URL, anon key (public), service-role key (**server only**). Copy connection strings (pooled and direct) for Prisma.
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
| `DEMO_PASSWORD_STUDENT`, `DEMO_PASSWORD_ADMIN` | **server only** | Seed and demo-login |

Share real values with teammates through a private channel (not the repo, not chat logs that are public).

## 5. First run (after T-00 and T-02)

```bash
npm install
npx prisma migrate dev      # applies migrations to the dev database
npx prisma db seed          # structure data + demo accounts (reads passwords from env)
npm run dev                 # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build` (script names fixed in T-00).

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
