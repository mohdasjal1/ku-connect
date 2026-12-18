# Progress

Single source of truth for status. Update after every task and before every compaction (see [`CLAUDE.md`](CLAUDE.md) §4–5). Statuses: `NOT STARTED`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE` (DONE only when acceptance criteria are verified with evidence).

Parallel-safe editing: each developer edits **only their own task rows** and adds entries to the logs (append, newest last). See [`development/GIT_WORKFLOW.md`](development/GIT_WORKFLOW.md#updating-progress-without-conflicts).

## 1. Project status

| | |
|---|---|
| Phase | Development started (M1 Foundation) |
| Last updated | 2026-12-18 (T-00 bootstrap) |
| Repository | `github.com/mohdasjal1/ku-connect` (private); Next.js app at the root |
| Frontend | NOT STARTED |
| Backend | NOT STARTED |
| Integration | NOT STARTED |
| Deployed | No |
| Next milestone | M1 Foundation (T-00 … T-04) |
| Key dates | Build 18–21 Dec 2026; internal evaluation 21 Dec 2026 |

## 2. Completed pre-development work

| Item | Status | Evidence |
|---|---|---|
| Brainstorming and research | DONE | Team research report (not in package) |
| Product spec v1.0 | DONE (approved) | [`docs/SPEC.md`](docs/SPEC.md) |
| Design system "campus notice board" | DONE (approved) | [`design/design-system/`](design/design-system/), [`design/DESIGN_TOKENS.json`](design/DESIGN_TOKENS.json) |
| UI/UX screens, 5 groups, 23 screens × desktop + phone, all drawn states | DONE (approved; group 5 approved without an automated visual check) | [`design/prototypes/`](design/prototypes/), 166 PNGs in [`design/screens/`](design/screens/) |
| Developer handoff package | DONE (this package) | This folder |

## 3. Task status

| Task | Title | Status | Owner | Branch / PR | Verified evidence |
|---|---|---|---|---|---|
| T-00 | Bootstrap repository and tooling | DONE | Lead dev | [PR #1](https://github.com/mohdasjal1/ku-connect/pull/1), merged 2026-12-18 (`747d2b4`) | Local: lint ✓, typecheck ✓, unit 1/1 ✓, build ✓, e2e 2/2 ✓ (phone + desktop). CI run 50276759439: all steps green. |
| T-01 | Design tokens and base UI components | NOT STARTED | — | — | — |
| T-02 | Database schema, RLS policies and seed | DONE | Lead dev | [PR #2](https://github.com/mohdasjal1/ku-connect/pull/2), merged 2026-12-18 (`03b80cc`); CI green | 2026-12-18 local: lint ✓, typecheck ✓, unit 19/19 ✓, build ✓ (no secrets in `.next/static`), e2e 2/2 ✓, live DB `npm run test:db` 17/17 ✓ (RLS on all tables, browser writes denied, own-messages-only read, private bucket, seed idempotent). 3 migrations applied to the Mumbai project. |
| T-03 | Auth: signup, login, demo accounts, password reset | IN PROGRESS | Lead dev | `feat/T-03-auth` | API, proxy and tests done; pages wait on T-01 |
| T-04 | App shell, navigation, More, coming soon, errors, no-access | NOT STARTED | — | — | — |
| T-05 | Walls API | NOT STARTED | — | — | — |
| T-06 | Walls UI | NOT STARTED | — | — | — |
| T-07 | People: batchmates and Discover | NOT STARTED | — | — | — |
| T-08 | Messaging API | NOT STARTED | — | — | — |
| T-09 | Messaging UI and Realtime chat | NOT STARTED | — | — | — |
| T-10 | Trip planner data research and seed | NOT STARTED | — | — | — |
| T-11 | Trip planner engine API | NOT STARTED | — | — | — |
| T-12 | Trip planner UI, map and saved home | NOT STARTED | — | — | — |
| T-13 | Home dashboard | NOT STARTED | — | — | — |
| T-14 | Profile and settings | NOT STARTED | — | — | — |
| T-15 | Admin: users, voucher view, ban/unban | NOT STARTED | — | — | — |
| T-16 | Admin: reports queue | NOT STARTED | — | — | — |
| T-17 | First things first (if time allows) | NOT STARTED | — | — | — |
| T-18 | Privacy and security verification | NOT STARTED | — | — | — |
| T-19 | Responsive, accessibility and visual QA | NOT STARTED | — | — | — |
| T-20 | Deploy and demo readiness | NOT STARTED | — | — | — |

## 4. Current task

T-03 Auth (branch `feat/T-03-auth`), lead dev. Backend done; the pages (S02, S03, S04, S24) need T-01's tokens and components.

## 5. In progress

T-03: API routes, `src/proxy.ts` and tests committed. Pages not started (T-01 dependency).

## 6. Upcoming (next 3)

1. T-01 Design tokens and components (unblocks every screen, including T-03's pages).
2. T-03 pages S02, S03, S04, S24 and the e2e tests for AC1 and AC3.
3. T-05 (backend core lane).

## 7. Blockers

| ID | Blocker | Affects | Needed from |
|---|---|---|---|
| B-1 | ~~No repository exists yet~~ | — | **Resolved 2026-12-18**: repository exists with the handoff package on `main` |
| B-4 | ~~Supabase project not created yet~~ | — | **Resolved 2026-12-18**: project in ap-south-1 (Mumbai); keys shared privately by the lead dev |
| B-2 | ~~Open questions marked High (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26)~~ | — | **Resolved 2026-12-17**: defaults approved (D-019) |
| B-3 | Member assignment (Q-19) | Ownership columns | Team |

## 8. Known bugs and technical debt

None in code (no code yet). Design-level issues are listed in `docs/OPEN_QUESTIONS.md` §A.

## 9. Recent decisions

See [`docs/DECISIONS.md`](docs/DECISIONS.md). Latest: D-016 … D-018 (design system, light mode, screen approval) and recommendations D-100 … D-105 (including the Point 9 label correction).

## 10. Verification status

| Check | Status |
|---|---|
| Lint / typecheck / tests / build | Passing on `main` (locally and in CI, PR #1, 2026-12-18); passing locally on `feat/T-02-database` incl. `npm run test:db` 17/17 |
| Handoff package links and files | Audited on 2026-12-17 (see `CHANGELOG.md`) |
| Screen exports | 166 PNGs rendered from approved prototypes on 2026-12-17 |

## 11. Session handoff

One sub-entry per developer (`### T-XX (name)`). Each developer overwrites only their own sub-entry.

### Handoff package (2026-12-17)

**Last session (2026-12-17, handoff generation):** Created this package from the approved spec, design system and screen prototypes. No production code written.
**Unfinished:** Nothing in the package. Open questions await team answers.
**Next step:** Create the GitHub repository (human), copy this package in, then start T-00 following `tasks/T-00-bootstrap-repository-and-tooling.md`.
**Pending verification:** Group 5 screens (S17–S23) were never visually checked in the Claude viewer before approval; the exported PNGs were produced in headless Chrome and look correct, but a human should skim them once.

### T-00 (lead dev)

**Last session (2026-12-18):** Scaffolded Next.js 16.5.3 in a scratch folder (CLI refuses non-empty dirs), moved it into the repo, deleted the scratch folder. Replaced the starter page with a placeholder (`src/app/page.tsx`, `layout.tsx`, `globals.css`). Added Vitest 4 + RTL (`vitest.config.mts`, `src/app/page.test.tsx`), Playwright (`playwright.config.ts`, `tests/e2e/smoke.spec.ts`), `@axe-core/playwright`, scripts, `.nvmrc`, CI (`.github/workflows/ci.yml`). Docs: README Development section, CLAUDE.md Next.js 16 note, DECISIONS D-200…D-202, OPEN_QUESTIONS Q-16/17/20/23 approved, CHANGELOG.
**Verification (local, Node 22.19, Windows):** `npm run lint` exit 0 · `npm run typecheck` exit 0 · `npm test` 1 passed · `npm run build` exit 0 (routes `/`, `/_not-found`) · `npm run test:e2e` 2 passed (phone 390, desktop 1280).
**Errors and attempts:** npm 10.9.0 crashed (`Cannot read properties of null (reading 'edgesOut')` in arborist `#loadPeerSet`) when installing vitest; a plain package installed fine, so it is vitest's optional peer set. `npx npm@11 install` works; CI installs npm 11. Vitest 5 / jsdom 31 need Node ≥ 24.15, so pinned Vitest 4.1 + jsdom 27.
**Unfinished:** None. PR #1 merged by the lead dev on 2026-12-18; CI green. T-00 DONE.
**Next step:** Done; continued in T-02 below.
**Open questions raised:** None new. Q-19 (who owns which lane) still pending.

### T-02 (lead dev)

**Last session (2026-12-18):** Supabase project in ap-south-1 (Mumbai). Prisma 7.10.1 schema (`prisma/schema.prisma`, 23 tables, snake_case per Q-31) and 3 migrations applied: `20261218120000_init` (generated by `prisma migrate diff`), `…120100_security_rls_storage_realtime` (RLS on all tables, messages policy, CHECK constraints, private `vouchers` bucket 5 MB JPG/PNG/PDF, Realtime on `messages`), `…120200_messages_read_grant` (fix: SELECT grant on messages + `private.is_accepted_participant()`; revoked leftover browser privileges). Server code: `src/server/serializers.ts` (`toPublicUser`, `publicUserSelect`, `REMOVED_USER`), `auth-rules.ts` (`assertAccess`), `auth.ts` (`getSessionUser`, `requireStudent`, `requireAdmin`), `errors.ts` (`ApiError`, `errorResponse`), `db.ts` + `db-config.ts` (Prisma + pg adapter), `env.ts`, `demo-accounts.ts`; `src/lib/supabase/{server,browser,admin}.ts`. Seed `prisma/seed.ts` + `seed-data.ts`: 4 faculties, 5 departments, 5 programs × intake 2023–2027, demo students Hira/Bilal/Sana/Usman and **admin `admin@example.com`** (passwords from `DEMO_PASSWORD_*`), 3 sample posts + 1 reply (MOCK). Tests: unit (`src/server/*.test.ts`), live DB (`tests/db/*`, `npm run test:db`). Docs: DECISIONS D-204…D-206, OPEN_QUESTIONS Q-31, API_CONTRACTS (admin PublicUser, Proposed), SETUP_GUIDE §3/§5, `.env.example` hints, CHANGELOG.
**Verification (local):** lint ✓ · typecheck ✓ · `npm test` 19 passed · `npm run build` ✓ (no `sb_secret_`/pooler host/`DEMO_PASSWORD` in `.next/static`) · `npm run test:e2e` 2 passed · `npm run test:db` 17 passed (≈26 s) · seed ≈10 s, re-run safe · `prisma generate` works without DB env (CI).
**Errors and attempts:** (1) npm `latest` for `prisma` is `8.0.0-rc.45`; pinned 7.10.1 to match `@prisma/client`. (2) Prisma 7 has no `directUrl`; CLI uses `DIRECT_URL` via `prisma.config.ts`. (3) `db.<ref>.supabase.co` is IPv6-only, so both URLs use the pooler. (4) `migrate dev` shadow DB lacks Supabase `auth`, so used `migrate diff` + `migrate deploy`. (5) Live test found the messages policy unusable (no table grants on this project, and the subquery was blocked by conversations' RLS); fixed in migration 3 and pinned by a grants test. (6) Seed test timed out at 90 s with two ~50 s seed runs; batched batch inserts and one auth user list brought the seed to ≈10 s. (7) PowerShell `Get-Content -Raw` garbled UTF-8 in PROGRESS once; fixed before push; use the Edit tool for docs.
**Unfinished:** Push `feat/T-02-database` and open the PR (needs the lead dev's go-ahead); lead dev merges after CI.
**Still to verify:** Supabase Auth "URL Configuration" (site URL, `/reset-password` redirect) cannot be checked with the API keys; the lead dev confirms in the dashboard before T-03 password reset.
**Next step:** T-03 Auth on `feat/T-03-auth` from `main` after T-02 merges (or stacked on `feat/T-02-database`): read screen specs S02/S03/S04/S24 and API_CONTRACTS §1; write failing API tests first (signup success, duplicate email 409, voucher type/size 400, banned login 403, demo-login 404 when flag off). Reuse `DEMO_ACCOUNTS`, `requireStudent`/`requireAdmin`, `ApiError`, the admin Supabase client; session refresh goes in `src/proxy.ts` (Next.js 16).
**Open questions raised:** None new. API_CONTRACTS note on the admin PublicUser (null department/batch) is Proposed.
**Closed:** PR #2 merged by the lead dev on 2026-12-18 (`03b80cc`), CI green. T-02 DONE.

### T-03 (lead dev)

**Last session (2026-12-18):** Branch `feat/T-03-auth` from `main` `03b80cc`. Backend done with TDD: `src/features/auth/` (`voucher.ts` magic-byte check, `schemas.ts` Zod with screen copy, `login-rules.ts`, `route-access.ts`, `demo.ts`, `signup.ts` use case with injected I/O and rollback, `signup-deps.ts`, `session.ts` `signInAndCheck`). Routes: `POST /api/auth/{signup,login,demo-login,logout,forgot-password,reset-password}`, `GET /api/auth/demo-accounts`, `GET /api/me`, `GET /api/structure`, `GET /auth/callback`. `src/server/route.ts` (`apiRoute` awaits `connection()`, so Cache Components never prerenders an API GET), `requireUser()`, `toSelfUser`. `src/proxy.ts`: session refresh + route-table redirects; passes through without Supabase env (CI). Seed sets `app_metadata.role`. Live HTTP tests `tests/api/auth.test.ts` (`npm run test:api`). Docs: API_CONTRACTS (auth routes confirmed, PR pending), DECISIONS D-207…D-209, SETUP_GUIDE, `.env.example` (`DEMO_LOGIN_ADMIN_ENABLED`).
**Verification (local):** lint ✓ · typecheck ✓ · `npm test` 90 passed · `npm run build` ✓ (all API routes dynamic) · `npm run test:e2e` 2 passed · `npm run test:db` 17 passed · `npm run test:api` 21 passed against `npm run start`, leftover test users checked: none.
**Errors and attempts:** (1) `npm ci` hit EPERM while a dev server held a lightningcss DLL; reinstalled after it stopped. (2) npm 11 blocked `prisma`/`@prisma/engines` install scripts; approved in `allowScripts`. (3) `next build` typechecks config files and rejects importing a `.mts` path, so `vitest.api.config.mts` repeats the DB config instead of importing it. (4) PowerShell cannot pipe a here-string into `git commit -F -`; a mixed local commit was undone with `reset --soft` and redone with a message file.
**Unfinished:** Pages S02 Login, S03 Signup (3 steps), S04 Forgot password, S24 Set new password, all states, phone + desktop; e2e for AC1 (signup lands on My batch) and AC3 (each demo account one click); CHANGELOG entry. Blocked on T-01 (tokens, Field, Button, StateBlock, Stepper, Identity, BatchStamp).
**Still to verify:** Supabase Auth URL Configuration must allow `http://localhost:3000/auth/callback**` (D-208); then a manual reset-email test (free-plan email limit, Q-07). CI run of the proxy without env happens on the PR.
**Next step:** Once T-01 lands (or the lead dev decides who builds it), build S02 first (login + demo panel wired to `/api/auth/login`, `/api/auth/demo-accounts`, `/api/auth/demo-login`), then S03, S04, S24.
**Open questions raised:** Who builds T-01 now (blocks the auth pages). Q-29 (demo "reset every night" copy) is still pending and affects S02.
