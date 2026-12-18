# Decisions log

Append-only. Newest at the bottom of each section. Each decision has an ID (D-xxx), date, status and who made it. To change a decision, add a new one that supersedes it; never edit history.

Status: **Approved** (team/owner decided), **Recommendation** (proposed, awaiting approval), **Superseded**.

## Product and design decisions (Approved before handoff)

| ID | Date | Decision | By | Source |
|---|---|---|---|---|
| D-001 | 2026-12 | Positioning "Meet your batch before day one"; batchmates are the main feature. | Team | Spec §16 |
| D-002 | 2026-12 | Website first, mobile-first layout; native app later. | Team | Spec §16 |
| D-003 | 2026-12 | Stack: Next.js (TS, Tailwind), Supabase, Prisma, Vercel; free plans. | Claude, accepted by team | Spec §5, §16 |
| D-004 | 2026-12 | Architecture: Hybrid C. | Team | Spec §6 |
| D-005 | 2026-12 | Phase 1 features: signup, My batch, messaging, Discover, walls, trip planner, First things first, admin. | Team | Spec §16 |
| D-006 | 2026-12 | Verification: fee voucher upload; no admin approval for the 21st; automation later. | Team | Spec §16 |
| D-007 | 2026-12 | Messaging: Instagram-style requests. | Team | Spec §16 |
| D-008 | 2026-12 | Visibility: name, department and batch only. | Team | Spec §16 |
| D-009 | 2026-12 | Walls: general (all), department (department only), batch (batch only). | Team | Spec §16 |
| D-010 | 2026-12 | Batch wall posts require a title (user correction during spec review). | Asjal Amir | Spec F6 |
| D-011 | 2026-12 | First things first: team-written, admin-edited. | Team | Spec §16 |
| D-012 | 2026-12 | Reporting messages: Phase 2. | Team | Spec §16 |
| D-013 | 2026-12 | Trip planner: one owner, research first, 2 or 3 seeded areas, ends at the department. | Team | Spec §16 |
| D-014 | 2026-12 | Brands fictional for now. | Team | Spec §16 |
| D-015 | 2026-12 | Values proposed by Claude and accepted, open to change: 7-day decline wait, two reply levels, points values, text limits, 20 requests/day, batch change once, walking-only gate leg, blocks don't hide wall content, 5 MB voucher limit, upvotes on the batch wall, accepted reply changeable, 3-second live-message target, deleted account content as "Removed user". | Claude, accepted by team | Spec §16 |
| D-016 | 2026-12-17 | Design system "campus notice board" (paper, ink green, highlighter yellow; Bricolage Grotesque + Inter Tight; Lucide icons; no KU crest). | Asjal Amir | Design system artifact |
| D-017 | 2026-12-17 | Light mode only for the 21st. | Asjal Amir | Conversation |
| D-018 | 2026-12-17 | Screen groups 1–5 (23 screens, desktop + phone, all states) approved. Group 5 was approved without an automated visual check. | Asjal Amir | Conversation |
| D-019 | 2026-12-17 | Recommended defaults accepted for the 8 High open questions: Q-01 (no report reasons; hide the line on S21), Q-03 (own content shows count only, no upvote button), Q-06b (S25 built from StateBlock as described), Q-07 (Supabase "Confirm email" off), Q-08 (server-only demo login behind `DEMO_LOGIN_ENABLED`, passwords only in server env), Q-10 (Leaflet + OpenStreetMap tiles with attribution), Q-11 (seed the listed departments), Q-26 (Admin demo row only on a demo-only project; off after evaluation). | Asjal Amir | OPEN_QUESTIONS.md |

## Handoff recommendations (awaiting approval)

| ID | Date | Recommendation | Related |
|---|---|---|---|
| D-100 | 2026-12-17 | Claude corrected the landing prototype (`Main.dc.html`): the Point 9 leg no longer shows "may have changed", because June 2025 data is newer than 2024 (BR17). The exported PNGs and saved prototype include this correction. Needs owner confirmation. | Q-22 |
| D-101 | 2026-12-17 | Use Next.js App Router, `@supabase/ssr`, latest patched Next.js 16.x. | ARCHITECTURE.md |
| D-102 | 2026-12-17 | Proposed routes and API contracts as in ARCHITECTURE.md and API_CONTRACTS.md. | — |
| D-103 | 2026-12-17 | Proposed Prisma schema in DATABASE_REQUIREMENTS.md. | T-02 |
| D-104 | 2026-12-17 | Recommended defaults for the remaining Medium and Low questions in OPEN_QUESTIONS.md (High ones approved in D-019). | — |
| D-105 | 2026-12-17 | Git workflow: trunk `main` + short-lived feature branches + PR review (development/GIT_WORKFLOW.md). | — |

## Implementation decisions (add during development)

| ID | Date | Decision | By | Task / PR |
|---|---|---|---|---|
| D-200 | 2026-12-18 | Recommended defaults approved for Q-16 (Vitest + React Testing Library, Playwright, `@axe-core/playwright`), Q-17 (admin has no batch; `batchId` nullable for ADMIN only), Q-20 (one multipart `POST /api/auth/signup`; delete the auth user if the voucher upload fails) and Q-23 (Zod; installed when first used in T-02/T-03). | Project owner (lead dev) | T-00 |
| D-201 | 2026-12-18 | Bootstrap versions: Next.js 16.5.3 (App Router, `src/`, React Compiler, Cache Components as generated), React 19.3.1, Tailwind CSS 4.3.3, TypeScript 5 strict, ESLint 10 + `eslint-config-next` 16.5.3. Tests: Vitest 4.1 + jsdom 27 (Vitest 5 / jsdom 31 need Node ≥ 24.15; the team runs Node 22), React Testing Library 16, Playwright 1.66, `@axe-core/playwright` 4.14. Node 22 (`.nvmrc`, engines `>=22.12`). npm is the package manager; **use npm 11** (`npm install -g npm@11` or `npx npm@11 install …`) because npm 10.9 crashes (`reading 'edgesOut'`) resolving vitest's optional peers. CI uses npm 11. | Claude (T-00), lead dev | T-00 |
| D-202 | 2026-12-18 | Kept the `AGENTS.md` that `create-next-app` generated (Next.js 16 agent notes; `next dev` re-creates it) and referenced it from CLAUDE.md. Layout follows ARCHITECTURE §3: `src/app`, tests colocated as `*.test.tsx`, e2e in `tests/e2e/*.spec.ts`. E2E runs against `next start` (production build) at 390 px and 1280 px. | Claude (T-00) | T-00 |
| D-203 | 2026-12-18 | Merge rights: only the lead dev (GitHub `codebykazim`) merges PRs into `main`. Teammates' PRs: lead dev reviews and merges. Lead dev's own PRs: may self-merge without a second reviewer once CI is green (bypasses the 1-review rule in GIT_WORKFLOW for the lead only). | Lead dev | T-00 |
| D-204 | 2026-12-18 | **Database (T-02).** Supabase project in **ap-south-1 (Mumbai)**. Schema confirmed from DATABASE_REQUIREMENTS with: snake_case tables/columns (Q-31), relations and FKs, `Department.name` unique, `Program @@unique([departmentId, code])`, `Post.acceptedReplyId` unique FK (SetNull), `Vote`/`Reply`/`Message`/`RouteStop` cascades, `createdAt` on votes, `updatedAt` on guide pages, CHECK constraints in SQL (admin-only null batch, post scope ↔ scope_id, ≤3 tags, one vote/report target, ordered conversation pair, no self-block). **Prisma 7.10.1** pinned (npm `latest` tag points at an 8.0 RC): `prisma.config.ts` (no `directUrl` in 7.x) uses `DIRECT_URL` (session pooler, 5432) for the CLI; the app uses `DATABASE_URL` (transaction pooler, 6543) through `@prisma/adapter-pg`. The direct host `db.<ref>.supabase.co` is IPv6-only and unreachable on IPv4 networks, so both URLs use the pooler. pg TLS uses `rejectUnauthorized: false` (Supabase CA; still encrypted). Migrations are generated with `prisma migrate diff` and applied with `prisma migrate deploy` (no shadow DB, which lacks Supabase's `auth` schema). | Claude (T-02), lead dev | T-02 |
| D-205 | 2026-12-18 | **Security model as built.** This Supabase project grants browser roles no table privileges by default. Final state, enforced by `tests/db/rls.test.ts`: RLS on every `public` table; browser roles hold exactly one privilege (`SELECT` on `messages` for `authenticated`); one policy (participants of `ACCEPTED` conversations read their messages) using `private.is_accepted_participant()` (SECURITY DEFINER, schema not exposed by the API); leftover TRUNCATE/REFERENCES/TRIGGER/MAINTAIN revoked now and by default. Voucher bucket created by migration: private, 5 MB, JPG/PNG/PDF (BR-024), no storage policies. Realtime publication: `messages` only. | Claude (T-02) | T-02 |
| D-206 | 2026-12-18 | **New packages (T-02):** `@prisma/client`, `prisma` and `@prisma/adapter-pg` 7.10.1, `pg`, `@supabase/supabase-js`, `@supabase/ssr`, `zod` (Q-23), `server-only` (build-time guard against server code in client bundles; Next.js pattern), dev `tsx` (seed runner) and `@types/pg`. npm 11 blocks dependency install scripts by default: `esbuild` (via tsx) approved in `package.json` `allowScripts`. `postinstall` runs `prisma generate`; the client is generated to `src/generated/prisma` (git-ignored). | Claude (T-02), lead dev | T-02 |
| D-207 | 2026-12-18 | **Auth API as built (T-03).** All sign-ins happen server-side in route handlers with `@supabase/ssr`, which sets the session cookie; the browser never calls Supabase Auth directly. Every sign-in is followed by a database check: banned → `403 BANNED` and the session is signed out at once; missing or deleted → the same `401` as a wrong password (no enumeration). Signup is one use case with injected I/O (`src/features/auth/signup.ts`) so its rollback (voucher removed, auth user deleted) is unit-tested; voucher type is decided from the file's first bytes, not its name or MIME type. Feature code lives in `src/features/auth/`; route handlers use `apiRoute()` (`src/server/route.ts`), which awaits `connection()` so Cache Components never prerenders an API GET. Live HTTP tests: `npm run test:api` (needs a running app; not in CI). npm `allowScripts` now also approves `prisma` and `@prisma/engines` (their install scripts were blocked). | Claude (T-03), lead dev | T-03 |
| D-208 | 2026-12-18 | **Password reset flow.** `POST /api/auth/forgot-password` calls Supabase `resetPasswordForEmail` with `redirectTo = <site>/auth/callback?next=/reset-password` (PKCE). `GET /auth/callback` exchanges the code for a recovery session and opens S24; a bad or expired code opens S24 with `?error=expired`. Limitation: the link must be opened in the same browser that asked for it (PKCE verifier cookie). Supabase redirect allow-list: `<site>/auth/callback**`. | Claude (T-03), lead dev | T-03, S24, Q-06a |
| D-209 | 2026-12-18 | **Role for redirects; Admin demo flag.** `src/proxy.ts` (Next 16 Proxy) refreshes the session and does only coarse signed-in/signed-out redirects from the USER_ROLES route table. It reads the role from the verified JWT (`app_metadata.role`, set by the seed and signup) only to pick `/home` or `/admin/users`; the `users` table stays the authority for every permission. `/reset-password` stays open with a session. Without Supabase env (CI) the proxy passes requests through; API routes still refuse anonymous calls. Implementing approved Q-26: the Admin demo row and admin demo-login need `DEMO_LOGIN_ADMIN_ENABLED=true` in addition to `DEMO_LOGIN_ENABLED`; set it only on a demo-only project. | Claude (T-03), lead dev | T-03, Q-26 |