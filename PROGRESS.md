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
| T-01 | Design tokens and base UI components | IN PROGRESS | Lead dev | `feat/T-03-auth`, `feat/T-08-messaging-api` | Tokens, styling approach (D-210) and 8 components done in T-03; shell, StateBlock, Dialog and message pieces added in T-04/T-09; open: PostCard, RouteLeg component, Toast, SegmentedSwitch, gallery |
| T-02 | Database schema, RLS policies and seed | DONE | Lead dev | [PR #2](https://github.com/mohdasjal1/ku-connect/pull/2), merged 2026-12-18 (`03b80cc`); CI green | 2026-12-18 local: lint ✓, typecheck ✓, unit 19/19 ✓, build ✓ (no secrets in `.next/static`), e2e 2/2 ✓, live DB `npm run test:db` 17/17 ✓ (RLS on all tables, browser writes denied, own-messages-only read, private bucket, seed idempotent). 3 migrations applied to the Mumbai project. |
| T-03 | Auth: signup, login, demo accounts, password reset | DONE | Lead dev | [PR #3](https://github.com/mohdasjal1/ku-connect/pull/3), merged 2026-12-18 (`64830f5`); CI green | Local: lint ✓, typecheck ✓, unit 188 ✓, build ✓, e2e 18 ✓ (axe on all 4 auth pages, live AC1 + AC3), `test:api` 21 ✓, `test:db` 17 ✓. Reset flow checked live on `main`: email sent, link → S24, new password works, old refused, reused link → expired. |
| T-04 | App shell, navigation, More, coming soon, errors, no-access | DONE | Lead dev | `feat/T-08-messaging-api` (with T-08, T-09) | 2026-12-19 local: lint ✓, typecheck ✓, unit/component 257 ✓, build ✓, e2e 32 ✓ (phone + desktop, axe on landing/404/More/chat), `test:api` 38 ✓, `test:db` 17 ✓; AC24, AC25 e2e; placeholders name their tasks (D-213) |
| T-05 | Walls API | DONE | Claude for the lead dev | [PR #7](https://github.com/mohdasjal1/ku-connect/pull/7), merged 2026-12-19 (`c9b2aed`); CI green | 2026-12-19 local: lint ✓, typecheck ✓, unit 334/334 ✓ (53 new; with main merged), build ✓, `test:api` 93/93 ✓ (walls 39 incl. race tests), `test:db` 17/17 ✓, e2e 36/36 ✓; no leftover test rows. AC4–AC9, BR-012/013/014 at API level |
| T-06 | Walls UI | DONE | Claude for the lead dev | [PR #9](https://github.com/mohdasjal1/ku-connect/pull/9), merged 2026-12-19 (`0807724`); CI green | 2026-12-19 local: lint ✓, typecheck ✓, unit/component 405 ✓ (67 new), build ✓, e2e `walls.spec.ts` J3 4/4 ✓ (repeat-each 2) (phone + desktop: AC4–AC9, BR-012, axe on S06/S08/S09/S10), full e2e 37/38 (only failure: pre-existing intermittent `/login` axe check on the demo buttons, untouched by this branch), `test:api` walls 39/39 ✓; no t06 users left; visual pass at 390/1280; fresh whole-branch review done, its 5 fixes test-first |
| T-07 | People: batchmates and Discover | DONE | Lead dev | `feat/T-08-messaging-api` (with T-08, T-04, T-09) | 2026-12-19 local: lint ✓, typecheck ✓, unit/component 268 ✓, build ✓, `test:api` 47 ✓ (9 people: AC14 both ways, AC16 fields), e2e 34 ✓ (request sent from Discover, axe on S07/S13) (D-215) |
| T-08 | Messaging API | DONE | Lead dev | `feat/T-08-messaging-api` | 2026-12-19 local: lint ✓, typecheck ✓, unit 222 ✓ (34 messaging rules), build ✓, `test:api` 38 ✓ (17 messaging: AC10, AC11, AC13, AC14, AC15, BR-005, BR-007, Realtime < 3 s), `test:db` 17 ✓, e2e 18 ✓; no test users left |
| T-09 | Messaging UI and Realtime chat | DONE | Lead dev | `feat/T-08-messaging-api` (with T-08, T-09) | 2026-12-19 local: lint ✓, typecheck ✓, unit/component 257 ✓, build ✓, e2e 32 ✓ (phone + desktop, axe on landing/404/More/chat), `test:api` 38 ✓, `test:db` 17 ✓; two-browser e2e AC10–AC14, AC12 5–920 ms after the message is stored (D-214) |
| T-10 | Trip planner data research and seed | DONE | Trip owner | PR #13, merged 2026-12-20 | 2026-12-20 merged to main (PR #13), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). T-10 not field-verified: 25 stop coordinates, walk times and fares pending the campus survey (Q-39). |
| T-11 | Trip planner engine API | DONE | Trip owner | PR #14, merged 2026-12-20 | 2026-12-20 merged to main (PR #14), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-12 | Trip planner UI, map and saved home | DONE | — | PR #15, merged 2026-12-20 | 2026-12-20 merged to main (PR #15), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-13 | Home dashboard | DONE | Claude (for Asjal) | PR #11, merged 2026-12-20 | 2026-12-20 merged to main (PR #11), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-14 | Profile and settings | DONE | Claude for the lead dev | PR #12, merged 2026-12-20 | 2026-12-20 merged to main (PR #12), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-15 | Admin: users, voucher view, ban/unban | DONE | Lead dev | PR #6, merged 2026-12-20 | 2026-12-20 merged to main (PR #6), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-16 | Admin: reports queue | DONE | Claude for the lead dev | PR #17, merged 2026-12-20 | 2026-12-20 merged to main (PR #17), CI green. Main re-verified: lint, typecheck, unit 598, `test:api` 123 (8 files), e2e 52/52 (phone + desktop). |
| T-17 | First things first (if time allows) | NOT STARTED | — | — | — |
| T-18 | Privacy and security verification | DONE | Claude for the lead dev | [PR #19](https://github.com/mohdasjal1/ku-connect/pull/19), merged 2026-12-20 | 2026-12-20 local: `npm run test:security` 49 ✓ (AC16 scan of 17 student-facing reads with planted email, voucher path and home, scanner self-test, AC17 admin routes 9 × visitor 401 / student 403, visitor sweep, secret scan of tracked files and `.next/static`), `test:db` 17 ✓ (RLS, browser writes denied, private bucket). No finding in the app; the short demo password is logged as Q-40. |
| T-19 | Responsive, accessibility and visual QA | DONE | Claude for the lead dev | [PR #19](https://github.com/mohdasjal1/ku-connect/pull/19), merged 2026-12-20 | 2026-12-20 local: `tests/e2e/qa.spec.ts` 10 ✓: 7 public + 13 student + 3 admin screens at 360, 390 and 1280 px (no horizontal scroll, no serious/critical axe, one h1, screenshots in `test-results/qa/`), keyboard focus always visible on Login and Home. Fixed: Trip and Admin Users overflowed at 360 px, demo buttons failed `label-content-name-mismatch`. Not done: Firefox and Safari (WebKit) smoke. |
| T-20 | Deploy and demo readiness | NOT STARTED | — | — | — |

## 4. Current task

None active. T-18 and T-19 are merged (PR #19). Open: T-01 (components gallery and registry, housekeeping), T-17 First things first (placeholder at `/guide`), T-20 deploy.

## 5. In progress

Nothing in review.

## 6. Upcoming (next 3)

1. T-20 Deploy: Vercel by the repo owner, functions in Mumbai (`bom1`), Supabase redirect URLs, strong demo passwords (Q-40), demo run sheet.
2. Firefox and Safari (WebKit) smoke, which T-19 did not cover.
3. T-17 First things first (if time allows); campus survey for T-10 (Q-39).

## 7. Blockers

| ID | Blocker | Affects | Needed from |
|---|---|---|---|
| B-1 | ~~No repository exists yet~~ | — | **Resolved 2026-12-18**: repository exists with the handoff package on `main` |
| B-4 | ~~Supabase project not created yet~~ | — | **Resolved 2026-12-18**: project in ap-south-1 (Mumbai); keys shared privately by the lead dev |
| B-2 | ~~Open questions marked High (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26)~~ | — | **Resolved 2026-12-17**: defaults approved (D-019) |
| B-3 | Member assignment (Q-19) | Ownership columns | Team |

## 8. Known bugs and technical debt

- API calls take 1–4 s from a laptop (Auth check + several round trips to the Mumbai database). Deploy functions in Mumbai (Q-36).
- `tests/db/seed.test.ts` counts every `@example.com` user, so it fails if someone runs the auth/API tests (temporary `t03-`/`t08-` users) against the shared project at the same time. Rerun alone; better: count only the demo emails.
- Fixed in T-14: `src/features/messaging/ui/Chat.test.tsx` hard-coded 19 Dec as "Today" and failed on every later day (also in CI).
- `/login` axe check (`tests/e2e/auth.spec.ts`) fails intermittently with `label-content-name-mismatch` on the demo account buttons (3 of 6 runs on 2026-12-19, both viewports). Not touched by T-06; seen while verifying T-06. The button `aria-label` ("Sign in as …, …") does not always contain the visible text.
- Design-level issues are listed in `docs/OPEN_QUESTIONS.md` §A.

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
**Frontend (same day, same branch, at the lead dev's request):** First part of T-01 (D-210): `src/styles/tokens.css` + drift test, `src/styles/components.css` (approved `kc-` CSS + auth additions), Tailwind token utilities in `globals.css`, fonts via `next/font` in `layout.tsx`, components in `src/components/ui/` (Button, Field, Notice, Identity, BatchStamp, Stepper, PublicShell, Icon) with tests; `tests/unit/setup.ts` (RTL cleanup). Screens (D-211): `/login` (LoginForm + DemoAccounts), `/signup` (SignupWizard, XHR upload with progress/cancel), `/forgot-password`, `/reset-password`; client helper `src/lib/api-client.ts`. E2E `tests/e2e/auth.spec.ts`; Playwright loads `.env.local` when present. Docs: DECISIONS D-210, D-211; COMPONENT_LIBRARY "Implemented in code"; OPEN_QUESTIONS Q-32…Q-34; CHANGELOG.
**Verification (local, after frontend):** lint ✓ · typecheck ✓ · `npm test` 188 passed · build ✓ (`/login`, `/signup`, `/forgot-password` static; `/reset-password` partial prerender) · `npm run test:e2e` 18 passed (phone + desktop: axe no serious/critical on all 4 pages, keyboard path, expired link, live AC1 signup → success + `/api/me` batch "BSCS 2027", live AC3 all four demo students) · leftover `t03-` users: none. Screenshots compared with `design/screens/S02…S04` (phone and desktop): match except Q-32 (44 vs 48 px controls), Q-33 (short department names), Q-34 (no batchmate counts), Admin demo row hidden while `DEMO_LOGIN_ADMIN_ENABLED` is off.
**Frontend errors and attempts:** (5) RTL renders leaked between tests (no Vitest globals) → `tests/unit/setup.ts` cleanup. (6) Signup test ids were not UUIDs, so step 2 never advanced. (7) Cancel during upload left the screen stuck if the abort never resolved → cancel resets at once and ignores late replies. (8) A Suspense fallback form on `/login` was swapped after load and dropped focus/typing → page made fully static, `?next=` read at submit. (9) axe `label-content-name-mismatch` on the wordmark → removed the aria-label. (10) Playwright `getByLabel` substring-matched the card labelled "Set a new password" → `exact: true`.
**Unfinished:** Rest of T-01 (PostCard, RouteLeg, MessageBubble, app nav shells, Dialog, Toast, SegmentedSwitch, Tabs, gallery). `/home`, `/batch`, `/admin/users` do not exist yet (other tasks), so post-login pages 404 for now.
**Merged:** PR #3 (`64830f5`), CI green. Redirect URL `http://localhost:3000/auth/callback**` added in Supabase. Reset flow verified live with a throwaway account (removed): S04 → recovery email accepted by Supabase → link → S24 → new password logs in, old password 401, reused link → expired. Supabase refuses to email `@example.com` addresses (`email_address_invalid`), so demo accounts cannot reset; real addresses work. Inbox delivery itself not seen (free-plan SMTP, ~2–3 emails/hour, Q-07).
**Still to verify:** Reset email arriving in a real inbox (one manual try with the lead dev's own address). Vercel redirect URL at deploy (T-20).
**Next step:** Rest of T-01 or T-04 (app shell) so `/home` and `/batch` have a frame.
**Open questions raised:** Q-29 still pending (S02 copy). New: Q-32, Q-33, Q-34.

### T-08 (lead dev)

**Last session (2026-12-19):** Branch `feat/T-08-messaging-api` from `main` `40f961e`. TDD: `src/features/messaging/rules.ts` (decideRequest, decideSend, decideResponse, viewerStatus, relationFor, karachiDayStart) with 34 unit tests; `service.ts` (Prisma, one transaction per write, advisory locks per pair and sender); `schemas.ts` (Zod), `http.ts`. Routes: `GET/POST /api/conversations`, `GET /api/conversations/unread-count`, `GET /api/conversations/{id}`, `POST …/{id}/messages|accept|decline`, `GET/POST /api/blocks`, `DELETE /api/blocks/{userId}`. Messaging error codes added to `src/server/errors.ts` (+ `ruleError`). Live tests `tests/api/messaging.test.ts`. Docs: API_CONTRACTS §4 confirmed, DECISIONS D-212, Q-30 resolved, CHANGELOG.
**Verification (local):** see the T-08 row in section 3.
**Errors and attempts:** The Realtime test missed the event when it inserted 0.5 s after `SUBSCRIBED`. A probe showed Realtime and RLS work (event in ~0.1 s once settled), so the test now waits 2.5 s after `SUBSCRIBED`; the 3 s AC12 timer still starts at the send. T-09 must allow for this settle time (D-212 item 10).
**Unfinished / known limits:** A message or request to someone who blocked you is not stored, so it disappears for the sender after a reload (D-212 item 5). The blocked list shows banned or deleted people as "Removed user" with `id: null`, so they cannot be unblocked from S17 (rare; revisit in T-14 if needed).
**Still to verify:** CI run on the PR (the live API tests do not run in CI).
**Next step:** Lead dev reviews; with go-ahead push `feat/T-08-messaging-api` and open the PR. Then T-09 (UI) or help T-04. T-07 should reuse `relationFor()` for its `relation` field.
**Open questions raised:** None new; Q-14, Q-27, Q-28 copy questions still pending and affect T-09.

### T-04 + T-09 (lead dev, 2026-12-19)

**Done:** At the lead dev's request, T-04 (app shell, S01 landing, S18 More, S19 coming soon, S23 errors, S25 no-access, admin layout, labelled placeholders) and T-09 (S11 inbox, S12 chat with Realtime, optimistic send/retry, accept/decline/block, Dialog) on `feat/T-08-messaging-api`. Decisions D-213, D-214; components registered in COMPONENT_LIBRARY; Q-35, Q-36 raised. Fix to T-08 code: messaging transactions now allow 20 s (P2028 seen from a laptop).
**Verification:** lint ✓, typecheck ✓, unit/component 257 ✓, build ✓, e2e 32 ✓ (phone + desktop), `test:api` 38 ✓, `test:db` 17 ✓ (one earlier failure caused by someone else's test users on the shared project; passed on rerun). No test users left.
**Errors and attempts:** e2e first failed on slow loads (1–4 s per API call), a 5 s transaction timeout (fixed), double list refreshes per message (coalesced), the faded "404" contrast (now CSS-drawn), and hidden pages kept mounted by Next 16 matching text locators (use role/visible locators).
**Not done / pending:** Screens checked in e2e and by structure; a side-by-side visual pass with the lead dev is still worth doing. Q-35 (landing illustrations), Q-36 (deploy region), Q-14/Q-27/Q-28 copy.
**Next step:** Lead dev reviews; with go-ahead, push the branch and open one PR covering T-08, T-04 and T-09.

### T-07 (lead dev, 2026-12-19)

**Done:** At the lead dev's request, T-07 on the same branch: `GET /api/people`, `GET /api/batch/members`, `GET /api/people/{id}` (blocked never listed, public fields + `relation`, `conversationId`), S13 Discover with the message-request dialog and all states, S07 Batchmates with the batch header; `/batch` wall placeholder now has the header and tabs. Toast component. Avatar accessible-name fix (axe). `E2E_PORT` for e2e on a free port. D-215; contracts confirmed with additions.
**Verification:** lint ✓, typecheck ✓, unit/component 268 ✓, build ✓, `test:api` 47 ✓ and e2e 34 ✓, both against a server on port 3100 (port 3000 held by the lead dev's `next start`, left running; restart it to see the new build). No t07/t09 test users left. Four `t05-` users ("Test Ayesha…Danish", created 2026-12-18 by a teammate's T-05 tests) are still in the database; not touched.
**Next step:** Lead dev reviews; with go-ahead, push the branch and open one PR for T-08, T-04, T-09 and T-07.

### T-13 (Claude for Asjal, 2026-12-19)

**Done:** Branch `feat/T-13-home` from `main` (`d4bfeb2`). S05 Home: greeting (Karachi time), countdown from `NEXT_PUBLIC_CLASSES_START_DATE` (hidden when unset, Q-05), batchmates count, requests banner (real `/api/conversations?tab=requests`), My batch card (real `/api/batch/members`), trip card, department wall card, First things first teaser; default, new account, loading and error (Retry per card) states. Files: `src/features/home/*`, `src/mocks/home.ts`, `src/app/(app)/home/page.tsx`, CSS "Additions (T-13)". D-233.
**MOCK:** batch and department posts (T-05) and the saved trip (T-11), switched in `src/features/home/api.ts` (`WALLS_API_READY`, `TRIP_API_READY`). Dev only: `/home?mock=empty|error|slow` shows the other states.
**Not verified:** e2e and axe (Playwright's own browsers are not installed on this PC; screenshots were taken with Edge). `shell.spec.ts` AC25 expects one h1 on /home, which holds.
**Known issue:** 7 `AppShell.test.tsx` tests fail on `main` too (`localStorage` is undefined in the test environment on Node 26).
**Next step:** With the owner's go-ahead, push and open the PR. When T-05/T-11 are DONE, flip the flags, delete the mocks, recheck the states.

### T-15 (lead dev, 2026-12-19)

**Done:** Branch `feat/T-15-admin-users`, based on `main` after PR #5 (T-08, T-04, T-09, T-07) was merged; those four are now DONE. Admin users API (list/search/filter, detail with 60 s signed voucher URL, ban/unban with ModerationAction), S20 screen (desktop table + detail, phone list then detail, all states), banned-while-signed-in sign-out to `/login?banned=1`. D-216; contracts confirmed.
**Verification:** lint ✓, typecheck ✓, unit/component 280 ✓, build ✓, `tests/api/admin.test.ts` 7 ✓, `tests/api/messaging.test.ts` 17 ✓, e2e `admin.spec.ts` 2 ✓ (phone + desktop). Full e2e with 2 workers: 34 of 36; the messaging e2e times out on some runs because API calls to Mumbai took over 15 s (it passed alone at 3.3 s for Accept; no messaging code changed on this branch). The AC24 shell check now waits 15 s for `/api/me`, like the other live checks.
**Next step:** With the lead dev's go-ahead, push this branch and open its PR against `main`. Then T-14 Profile, or T-16 Reports once walls exist.
**Known issue:** live e2e is sensitive to latency from the laptop to Mumbai (Q-36).

### T-05 (Claude, for the lead dev)

**Session (2026-12-19):** Branch `feat/T-05-walls-api` from `main` `40f961e`. Design `docs/superpowers/specs/2026-12-19-t05-walls-api-design.md`, plan `docs/superpowers/plans/2026-12-19-t05-walls-api.md` (approved by the user). Built test-first:
- `src/features/walls/`: `schemas.ts` (Zod, BR-016/BR-022, tag normalising, `escapeLike`), `cursor.ts`, `rules.ts` (access, vote, accept, delete, depth, points deltas), `serialize.ts` (PublicUser + points only), `access.ts`, `points.ts` (`applyPoints`, `lockPost`), `posts.ts`, `replies.ts`, `votes.ts`, `reports.ts`, `http.ts`.
- Routes: `src/app/api/walls/[scope]/posts`, `walls/[scope]/[scopeId]/posts`, `posts`, `posts/[id]`, `posts/[id]/replies`, `posts/[id]/accepted-reply`, `replies/[id]`, `votes`, `reports`. Error codes in `src/server/errors.ts`.
- Tests: `src/features/walls/*.test.ts` (53), `tests/api/walls.test.ts` + `tests/api/walls-fixtures.ts` (39 live; throwaway `t05-…@example.com` students created through the service client and removed in `afterAll`).
- Decisions D-218 (points, take back on delete, post-row lock), D-219 (admin read-only), D-220 (no self-accept / self-report; Q-12, Q-13 defaults). Q-37 logged. API_CONTRACTS §2 confirmed with additions (`wall` header fields, `Post` shape, `Reply.reportedByViewer`, error codes).
**Review:** fresh-context branch review. Verdict "with fixes", 0 critical. Fixed with failing race tests first: reply vote vs reply/post delete left orphaned points or 500; accept vs un-flagging the question; accept vs reply delete 500; `loadLiveReply` null post (Prisma reads the relation separately).
**Errors and attempts:** (1) Prisma `contains` does not escape `%`/`_` → `escapeLike`. (2) Two runs failed mid-way with `Can't reach database server at aws-0-ap-south-1.pooler.supabase.com`: network drops, not code. During a drop, Supabase Auth being unreachable shows up as `401` (existing T-03 `getSessionUser` behaviour). (3) Playwright browser was not installed on this machine → `npx playwright install chromium`.
**Known minors (deferred):** a target deleted mid-request can still give a 500 in `createReply`, `reportContent`, `getPost` (no data damage). `applyPoints` could deadlock across two posts touching the same users in opposite order (sort by `userId`). `deletePost` updates points per author inside Prisma's default 5 s interactive transaction (very large threads over the pooler). `deleteReply` does not re-check `removedAt` under the lock.
**Still to verify:** review and merge by the lead dev; T-06 consuming the contract.
**Merged:** PR #7 (`c9b2aed`, merged by the lead dev 2026-12-19), CI green. Pushed as one signed commit (`1444394`): the repo ruleset requires signed commits on every branch; SSH signing set up on this laptop. The unsigned history is kept locally on `backup/T-05-walls-api-unsigned`.
**Next step:** T-06 Walls UI on a new branch from `main` (T-04 shell is merged). Read `tasks/T-06-…`, screen specs S06/S08/S09/S10/S25 and the confirmed walls contracts in API_CONTRACTS §2.
**Open questions raised:** Q-37 (admin posting on General). Q-12 and Q-13 defaults applied.

### T-06 (Claude, for the lead dev)

**Session (2026-12-19):** Branch `feat/T-06-walls-ui` from `main` `4871194`. Design `docs/superpowers/specs/2026-12-19-t06-walls-ui-design.md`, plan `docs/superpowers/plans/2026-12-19-t06-walls-ui.md` (the user asked the agent to decide open questions itself; calls recorded in D-221). Built test-first:
- `src/features/walls/types.ts` (browser-safe response types, moved out of `serialize.ts`); `src/features/walls/ui/`: `format.ts`, `SegmentedSwitch`, `Menu`, `VoteButton` + `useVote` (optimistic, rolls back with a toast), `PostCard`, `WallFeed`, `BatchWall` (S06), `WallsScreen` (S10 + S25), `PostDetail` + `ReplyThread` + `ReplyComposer` (S08), `PostForm` + `TagInput` (S09 new/edit), `useDepartmentName`.
- Pages: `/batch`, `/walls`, `/walls/department/[id]`, `/posts/[id]`, `/posts/new`, `/posts/[id]/edit`. Breadcrumbs in `nav.ts`. Icons plus, reply, flag, edit. CSS block "Walls (T-06)" in `components.css`. `BatchHeader` gained an action slot; the T-07 batch wall placeholder is gone.
- Tests: 62 new unit/component tests; `tests/e2e/walls.spec.ts` (J3, two live `t06-` students, removed afterwards).
**Verification:** see the T-06 row in section 3.
**Errors and attempts:** (1) Playwright `getByLabel("Title")` also matched the hidden `/batch` page's "Search titles and tags" (Next 16 keeps visited pages mounted) → exact labels. (2) "Reply" matched "Options for the reply by …" → `exact: true`. (3) First e2e points assertion was wrong (an upvote on a post credits its author): B = 12, A = 2. (4) Under the full parallel e2e run one J3 attempt timed out waiting for a reload (Mumbai latency, Q-36); passed on rerun. (5) One full unit run hit the 5 s default timeout on the first `PostForm` test (run took 117 s); passed alone and on rerun.
**Deferred (D-221):** admin department picker (Q-06d); author name opening a message request (S08 Recommendation); "Suggest a feature on the wall" (S19) still opens `/walls`, not the composer.
**Merged:** PR #9 (`0807724`, merged by the lead dev 2026-12-19), CI green.
**Next step:** T-14 Profile and settings on a new branch from `main`. T-13 Home can reuse `PostCard` and `WallFeed` for its previews.
**Open questions raised:** none new. Q-06e applied as drawn in its default.

### T-14 (Claude, for the lead dev)

**Session (2026-12-20):** Branch `feat/T-14-profile` from `main` `0807724`. Design `docs/superpowers/specs/2026-12-20-t14-profile-design.md`, plan `docs/superpowers/plans/2026-12-20-t14-profile.md` (the user asked the agent to decide the open questions; calls in D-222). Built test-first:
- API: `src/features/profile/` (`schemas.ts`, `rules.ts` `decideProgramChange`, `service.ts`), `PATCH`/`DELETE /api/me`, `POST /api/me/program-change`, `GET`/`DELETE /api/trip/saved`; `SelfUser` + `departmentName`, `program`, `intakeYear`; error code `PROGRAM_LOCKED`.
- UI: S17 `src/features/profile/ui/Profile.tsx` + `ProfileLists.tsx`, page `/profile` (placeholder gone), CSS block "Profile (T-14)", `SessionProvider.updateMe()`, shared `Dialog` centred (`margin: auto`).
- Tests: unit/component (27 new), `tests/api/profile.test.ts` (12 live, throwaway `t14-` students), `tests/e2e/profile.spec.ts` (phone + desktop, `t14e-` students).
- Also fixed `Chat.test.tsx` (date-bound fixture; failed from 20 Dec).
**Verification:** see the T-14 row in section 3. Visual pass at 390/1280 against `design/screens/S17-profile/*`: matches except the documented differences below.
**Differences from the references (D-222):** full-width cards (D-217) instead of 720 px; breadcrumb "Profile" (T-04) instead of "More / Profile"; password row says "Change it with a link sent to your email." (no "Last changed" data); delete dialog copy keeps messages (Q-38).
**Errors and attempts:** (1) The lead dev's `next dev` on port 3000 exited mid-session (not stopped by the agent); later runs used the agent's own server on 3100 (`API_BASE_URL`, `E2E_PORT`). (2) E2E first hit the 30 s default test timeout (about a dozen calls to Mumbai) → `test.setTimeout(120_000)`. (3) On phone the Unblock click was sometimes lost: closing the delete dialog returns focus to its opener and scrolls the page while Playwright clicks; the test now waits for that focus and for the DELETE response.
**Not done / deferred:** saving or editing the home itself (T-11/T-12, `PUT /api/trip/saved`); "Edit" opens `/trip`. Removed users in the blocked list cannot be unblocked (T-08 limit).
**Review (fresh reviewer, whole branch):** no critical. Fixed: deleted-session test now replays the old cookie; delete transaction 20 s (P2028 risk); focus moves to the section heading after Unblock/Remove. Deferred minors: a deleted user's other signed-in devices keep a valid token up to ~1 h and see a visitor shell (`GET /api/me` signs out only on `BANNED`); after a `422 PROGRAM_LOCKED` from another tab the section shows the old program until reload; focus after a program change falls to the page; no test for a failed saved-home remove; re-signup with the same email fails if the Auth delete failed (logged only).
**Next step:** lead dev reviews and merges the PR; then a `docs/T-14-done` PR.
**Open questions raised:** Q-38 (S17 delete copy vs spec). Q-14 default applied.

### T-10 (trip data, 2026-12-19)

**Last session (2026-12-19):** Branch `feat/T-10-trip-data` from `main` `ce42131`. `a27f525`: seed data in `prisma/seed/trip/*.json` (with `generate_seed.py`), loader `prisma/seed/trip.ts` (called from `prisma/seed.ts`, invents no values, skips and lists incomplete rows), validation test `tests/unit/trip-seed-data.test.ts`, `docs/TRIP_DATA_SOURCES.md`, `docs/TRIP_CAMPUS_SURVEY.md`, `NOTICE` (DAR Lab CC BY 4.0), D-230. `ddab562`: OpenStreetMap coordinates (ODbL) for 9 stops, all `verified: false`; Silver Jubilee Gate moved to a provisional OSM reference (the old point was off campus); ride minutes recalculated as estimates; Silver Jubilee Gate to UBIT walk kept as an 18 min spec estimate. Then this docs commit (D-231, Q-39, CHANGELOG, ROADMAP).
**Database:** full `npm run db:seed` ran once at 12:52 UTC (approved). Trip-only seed (`seedTrip` from a temporary script outside the repo) ran once at about 17:50 UTC: 27 stops, 20 routes, 73 route stops, 1 walk, 3 areas, read back afterwards. While it ran, other tables changed on the shared database (users 12 to 10, conversations and messages deleted, a block added and removed, one post "Which office handles ID cards 3523bc?" added). `seedTrip` writes only stops, routes, route_stops, walks and areas, so these came from someone else's API tests running at 17:49-17:51 UTC. Not caused by the seed; team to confirm no real data was lost.
**Verification (local):** lint ✓ · typecheck ✓ · `npm test` 281 passed · `npm run build` ✓. Not run: `test:db`, `test:api`, e2e (no UI in this task).
**Unfinished (needs field work or team decisions, not code):**
- **Stop coordinates:** 25 of 52 stops have none. Six matter for the seeded areas: Business Administration, Applied Physics, and the Point 8 and Point 6 boarding stops Bismillah Hotel, Golimar Chowrangi, Liaquatabad No. 10 and New Karachi Kala School. The other 19 serve areas that are not covered.
- **Campus walking times:** none has been timed on foot. Silver Jubilee Gate to UBIT is the spec's 18 min, an estimate; a map estimate gives about 27 min (straight line x1.3 at 80 m/min). Pharmacy, Mass Communication, Business Administration and Applied Physics have no walk. Building entrances are not pinned, and the Silver Jubilee Gate position is provisional.
- **KU Point fares and timings:** pickup 7:15-7:45 AM and return from 1:30 PM come from a secondary source (team doc citing Hamariweb, June 2025). The fare is "to be confirmed" (task: reported PKR 10-20; data text says PKR 10). The NIPA shuttle has no times. The KU Transport Office must confirm.
- **Bus fares:** the seed text "about Rs 50-80 (team to confirm)" has no source.
- **Bus directions:** DAR Lab routes are stored one way. Whether buses run both ways is unverified. Stored one way, Nazimabad has no valid route to KU. To decide in T-11 (Q-39).
- **Ride minutes:** all are estimates (straight line x1.3 at 18 km/h point, 15 km/h bus). None is field-verified.
**Not met yet:** AC "2–3 areas with full door-to-department paths" (Gulshan and Gulistan-e-Jauhar reach UBIT with estimates only; Nazimabad has no route stored one way). AC "every leg has source and last-checked date" holds for routes; 10 walks are pending. AC "licence attribution recorded" is met.
**Next step:** T-11 trip engine on a new branch from `feat/T-10-trip-data`; first decide Q-39 (bus direction) and the gate-to-department walk rule (D-231 item 6).
**Open questions raised:** Q-39.

### T-11 (trip engine, 2026-12-20)

**Last session (2026-12-19/20):** Branch `feat/T-11-trip-engine` from `feat/T-10-trip-data` (`ab83e15`), so the engine runs on the real seed data. Engine `src/features/trip/engine.ts` (pure, no database): stop and ride nodes, Dijkstra with a 5 min boarding penalty, alternatives by rerunning without the routes already used, options that share stops and times merged ("Point 6 or Point 9"), ranking by total minutes then fewest changes (BR-025), fares, stale flag (BR-017), pickup windows by direction, not covered and no-walking-data results (FR-029). Types `types.ts`, constants `constants.ts` (reads `prisma/seed/trip/constants.json`), schemas, service. Graph cache `src/server/trip/graph.ts`. Routes `src/app/api/trip/{areas,destinations,plan,saved}/route.ts`. Rules in D-232 (Proposed, owner did not answer the questions).
**Verification (local):** lint ✓ · typecheck ✓ · build ✓ · `npm test` 305 passed, 1 failed (`Chat.test.tsx`, date bug, not T-11). Trip tests: `src/features/trip/engine.test.ts` (19) and `tests/unit/trip-engine-seed.test.ts` (6: Gulshan, Jauhar and Nazimabad reach UBIT; UBIT to Gulshan; Pharmacy ends at a gate; under 500 ms per plan including graph build). `tests/api/trip.test.ts` (AC18–AC21, BR-018, <500 ms plan): 11 passed against `npm run start` on localhost:3000 (owner approved, 2026-12-19 ~21:50 UTC); its 2 test users and their saved homes were removed. Not run: `test:db`, other `test:api` files, e2e.
**What the seed data gives (all estimates):** Gulshan to UBIT 34 min (Point 6 or Point 9, then the 18 min spec walk). Jauhar 65 min (G-21). Nazimabad 71 min (45-A ridden against its stored direction, then Point 8), which works only with buses two-way (Q-39).
**Unfinished:** Team to confirm D-232 and Q-39. Then PROGRESS/ROADMAP to IN REVIEW, push and PR (owner's OK).
**Next step:** Push and PR with the owner's OK; then T-12 (S14 screen) can use the endpoints.
**Review fixes (2026-12-20, owner approved, not committed yet):** (#2) search continues until 9 merged journeys, so Nazimabad home now has 3 options; (#6) more than two merged routes show "first two +N more"; (#3) no stop within 1.5 km: 3 nearest within 3 km with a long-walk notice, beyond 3 km not covered (`maxFallbackWalkM`); (#4) point-only fares `minRs`/`maxRs` null; (#5) options merge only when note, source, date, stale flag, pickup window and fare text match too; the long-walk notice uses the minutes of the walk the fastest option takes. New tests written first (9 failed, then passed); 2 more found from sample runs (notice minutes, NIPA shuttle merge) were fixed with their tests in the same step. New unit tests for schemas, graph cache and service (mocked database). `Chat.test.tsx` left for its T-09 owner.
**Open questions raised:** None new. D-232 answers Q-39 as a proposal; Q-09 gets `maxFallbackWalkM` 3000 (Recommendation).

### T-12 (trip planner screen, 2026-12-20)

**Last session (2026-12-20):** Branch `feat/T-12-trip-ui` from `feat/T-11-trip-engine` (stacked: its PR goes to main after T-10 and T-11). Owner approved the plan with decisions A–F (D-226). Installed `leaflet` 1.9.4, `react-leaflet` 5.0.0, `@types/leaflet` 1.9.23 (React 19 compatible; `npm audit` shows 3 high issues that were already there, all from prisma). Engine: `Leg.path` per leg (tests first: 4 failed, then passed). New token `route` #D0201A. Screen `src/app/(app)/trip/page.tsx` → `src/features/trip/ui/`: `TripPlanner`, `DirectionSwitch`, `AreaCombobox`, `TripOptionCard`, `RouteLeg`, `TripMap` (+ `TripMapLazy`), `format.ts`, `map-layers.ts`, `trip.css`.
**Verification (local):** lint ✓ · typecheck ✓ · build ✓ · `npm test` 392 of 393 (only `Chat.test.tsx`, T-09 date bug); T-12 unit tests 51 (format 13, map layers 5, cards and legs 6, form 6, map 4, planner 12, engine paths 4, route token 1). E2E `tests/e2e/trip.spec.ts` 10 of 10 (J4, J5, not covered with pin drop, loading and before input, area not recognized; phone 390 and desktop 1280; axe: no serious or critical) with the API, `/api/me` and tiles faked, run in the installed Microsoft Edge (Playwright's own browser is not downloaded on this PC). Screenshots of every state in `test-results/t12-screens/` (not committed). Not run: API tests, db tests, other e2e files.
**Differs from the references:** route drawn red not green (owner, D-226); real OSM map instead of the sketch; "Shown on the map" on the selected card; visitor box adds "Already have an account? Log in"; department select uses the native select; the not-covered title says "this area" for a dropped pin.
**Unfinished:** Owner review, then commit, push and a stacked PR (owner's OK). After T-10/T-11 merge: retarget to main, then use main's shared SegmentedSwitch and drop the copied `kc-seg` CSS.
**Open questions raised:** None new. The T-10 and T-11 decisions were renumbered when they merged: seed D-230 and D-231, engine D-232, bus direction Q-39.

### T-16 (Claude, for the lead dev)

**Session (2026-12-20):** Branch `feat/T-16-admin-reports` from `main` `0807724`. Design `docs/superpowers/specs/2026-12-20-t16-admin-reports-design.md`, plan `docs/superpowers/plans/2026-12-20-t16-admin-reports.md` (the user asked the agent to decide open questions itself; calls in D-225). Built test-first:
- API: `GET /api/admin/reports?status=open|resolved`, `POST /api/admin/reports/{post|reply}/{id}/remove` and `…/dismiss` (`src/features/admin/reports.ts`, pure rules in `report-rules.ts`). Remove = soft delete for everyone, points taken back like a delete (D-218), removed accepted reply cleared, reports closed as REMOVED, ModerationAction recorded; both actions idempotent.
- Screen: `/admin/reports` (S21, `AdminReports.tsx`), CSS block "Admin reports (T-16)". S20 opens `/admin/users?user={id}` (View author).
- Also fixed the T-15 row to DONE (PR #6 merged).
**Verification:** see the T-16 row in section 3.
**Errors and attempts:** (1) First S21 layout put the heading beside the list: `kc-admin-reports` already existed in S20 CSS → renamed to `kc-reports-page`. (2) No Playwright browsers installed on this PC; e2e ran with the installed Chrome through an uncommitted local config (`channel: "chrome"`).
**Next step:** lead dev reviews and merges the PR; then a `docs/T-16-done` PR.
**Open questions raised:** none new. Q-01 applied (no reasons).

### T-18 and T-19 (Claude, for the lead dev)

**Session (2026-12-20):** Branch `feat/T-18-T-19-qa-security` from `main` after PR #18.
- Requests: password show/hide eye (`TextField` with `type="password"`, `kc-input-toggle`, icons `eye` and `eye-off`); signup list widened to 25 departments in 6 faculties (seed `prisma/seed-data.ts`, UBIT first with BSCS, BSSE and BSIT; seed run on the shared project: 25 departments, 27 programs, 135 batches).
- T-18: `vitest.security.config.mts`, `npm run test:security`, `tests/security/{fixtures,privacy,secrets}.test.ts`. Throwaway `t18-` students with planted private data, all removed afterwards.
- T-19: `tests/e2e/qa.spec.ts` (runs once, sets its own viewports).
- Fixed: `.kc-trip-main`, `.kc-trip-form`, `.kc-trip-grid` and `.kc-admin-grid` had an auto grid track that grew past 360 px (now `minmax(0, 1fr)`); Admin Users hides the department column below 640 px; demo login buttons take their name from the visible text (no `aria-label`).
**Errors and attempts:** the secret scan first flagged the demo student password inside the client bundle: it is 8 digits and sits inside library code ("0123456789"). Short values now match only as a whole quoted string (a self-test covers it). The admin demo button is not offered on the login page, so the QA spec signs in with the form.
**Not done:** Firefox and Safari smoke (browsers not installed here); manual comparison of every state against `design/screens/` beyond the screenshots in `test-results/qa/`.
**Open questions raised:** Q-40.
**Merged:** PR #19 (2026-12-20), CI green.
**Next step:** T-20 deploy.
