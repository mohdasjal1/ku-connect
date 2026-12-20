# Changelog

All notable changes to this project and its documentation. Newest first. Format: date, area, change, reference (task / decision / PR).

## 2026-12-20 — T-18 security, T-19 QA, password eye, more departments

- Password fields have a show/hide eye. Signup lists 25 departments in 6 faculties, UBIT included (seed re-run on the shared project).
- `npm run test:security` (49 live checks: AC16 response scan, AC17 admin guards, secret scan of the repo and the client bundle) and `tests/e2e/qa.spec.ts` (every screen at 360, 390 and 1280 px, axe, keyboard focus).
- Fixed: Trip and Admin Users scrolled sideways at 360 px; demo login buttons failed an axe label rule.
- New Q-40 (short demo passwords before a public deploy). Decision D-234.

## 2026-12-20 — T-16 Admin reports queue

- On `feat/T-16-admin-reports` (not merged): admin reports API (queue grouped per item, remove, dismiss) and the S21 screen (Open/Resolved tabs, cards, toasts, loading, empty, error). S20 opens a user from `/admin/users?user={id}`. Decisions in D-225; contracts in API_CONTRACTS §7 confirmed.
- PROGRESS: T-15 marked DONE (PR #6 merged 2026-12-19).
- Tests: 13 new unit/component tests, `tests/api/admin-reports.test.ts` (7 live), `tests/e2e/admin-reports.spec.ts` (J6 remove part, axe).

## 2026-12-20 — T-13 Home on real data

- Batch and department posts now read the walls API (T-05) and "My trip to KU" reads `GET /api/trip/saved` then `POST /api/trip/plan` (T-11), best option only. `src/mocks/home.ts` and the `?mock=` switch are removed (INTEGRATION_GUIDE). A saved home the planner cannot route shows the card error with Retry.

## 2026-12-20 — T-13 Home polish (D-224)

- Mini route map on the trip card; two balanced columns; dev badge hidden; phone tab bar respects the safe area. Tests: 22.

## 2026-12-19 — T-13 Home redesign (D-223)

- Home gets a hero with the date, greeting, live numbers and quick actions; a bento grid with the batch feed, trip, batchmates (real data), department wall and First things first; richer post rows. Tests: 20.

## 2026-12-19 — T-13 Home dashboard

- S05 Home replaces the placeholder: greeting, countdown (Q-05), message requests banner, My batch posts, My trip to KU, department wall, First things first; default, new account, loading and error states, each card on its own (D-233).
- Batch and department posts and the saved trip are labelled MOCK until T-05 and T-11.
- Tests: 17 (format helpers, every state, real API wiring, Retry).

## 2026-12-20 — T-12 Trip planner screen (in progress, local)

- S14 `/trip` for visitors (public header) and students: direction switch, area search with suggestions, drop a pin, department, up to 3 option cards with every leg, source line and "may have changed", fare notes, map (D-226).
- Map: Leaflet + OpenStreetMap; the selected option in the new `route` colour (#D0201A), rides solid, walks dashed; start, stop and destination markers.
- States: before input, loading, results both directions, not covered with the gate walk, area not recognized, engine notices, error with retry, saved, visitor sign-up prompt.
- Saved trip: one private home + department per student (save / remove); visitors are asked to sign up.
- API (Proposed): each `Leg` has `path`.
- Tests: 51 new unit tests; e2e J4/J5 and states at 390 and 1280 px with a faked API (10 passed, axe clean).

## 2026-12-20 — T-11 Trip planner engine API (in progress, local)

- Engine (`src/features/trip/engine.ts`): Dijkstra over stops and rides with a 5 min change penalty, up to 3 options ranked by total time then fewer changes, same-ride options merged, fares, stale flag, pickup window per direction, not covered + gate walk, "Walking directions coming soon" (D-232, Proposed).
- API: `GET /api/trip/areas`, `GET /api/trip/destinations`, `POST /api/trip/plan` (visitors allowed), `GET/PUT/DELETE /api/trip/saved` (owner only, BR-018). Graph cached per server instance.
- Review fixes: 3 options kept after merging same rides; long walk to the first stop gets a notice (none within 3 km = not covered); point-only fares have null rupee numbers; options merge only when every leg detail matches, more than two merged routes shown as "first two +N more" (D-232).
- Tests: 31 engine tests on a fixture graph, 8 on the T-10 seed data (under 500 ms per plan), schema, graph cache and service tests (61 trip unit tests). API tests for AC18–AC21: 11 passed (2026-12-19, before the review fixes).

## 2026-12-20 — T-14 Profile and settings

- API on `feat/T-14-profile` (not merged): `PATCH /api/me` (name), `POST /api/me/program-change` (once, `422 PROGRAM_LOCKED` after; race-safe), `DELETE /api/me` (soft delete, content stays as "Removed user", private data removed, Auth user deleted), `GET`/`DELETE /api/trip/saved`. `GET /api/me` adds department name, program and intake year (D-222).
- S17 `/profile` replaces the placeholder: header with points, Account (name edit, email, password reset link), Your program (picker, confirm, locked state), Saved home (remove, empty state, Edit → trip planner), Blocked people (Unblock), Log out, Delete account (type DELETE). Loading, empty and error states per section.
- Shared `Dialog` is now centred (the CSS reset had moved it to the top-left corner).
- Fixed `Chat.test.tsx`, which compared a fixed 19 Dec date with "Today" and failed from 20 Dec.
- Q-38 logged (S17 delete copy vs spec); Q-14 default applied.
- Tests: 27 unit/component tests, `tests/api/profile.test.ts` (12 live), `tests/e2e/profile.spec.ts` (phone + desktop, axe).

## 2026-12-19 — T-06 Walls UI

- Screens on `feat/T-06-walls-ui` (not merged): S06 batch wall, S10 General and department walls (search with highlight, sort, Show more, no-results, loading, error, empty "Day zero"), S08 post detail (two-level replies, Top/Newest, accept / change accepted, vote, reply, edit, delete with confirm, report with toast, removed and no-access states), S09 new and edit post (radio cards, counters, inline errors, tags, question toggle, Posting…). Replaces the T-04/T-07 placeholders.
- Optimistic votes with rollback; admin read-only; another department's wall shows "You don't have access" (AC4). Decisions in D-221; Q-06e applied.
- Tests: 62 unit/component tests; `tests/e2e/walls.spec.ts` J3 with two live students (AC4–AC9, axe).

## 2026-12-19 — T-05 Walls API

- Walls API on `feat/T-05-walls-api` (not merged): `GET /api/walls/{scope}/{scopeId?}/posts` (newest/top, title or tag search with literal wildcards, tag filter, cursor paging, wall header with member count), `POST /api/posts`, `GET/PATCH/DELETE /api/posts/{id}`, `POST /api/posts/{id}/replies` (two levels), `PATCH/DELETE /api/replies/{id}`, `PUT /api/votes` (toggle), `PUT /api/posts/{id}/accepted-reply`, `POST /api/reports` (once ever). Contracts confirmed in API_CONTRACTS, with the additions listed there.
- Points kept in `User.points`, changed in the same transaction as each vote, accept and delete; deleting content takes back what it earned (D-218). Every points write locks the post row, so concurrent taps and deletes cannot drift points.
- Admin read-only on all walls (D-219, Q-37); no accepting or reporting your own content (D-220); Q-12 and Q-13 defaults applied.
- Code in `src/features/walls/` (pure rules, schemas, cursor and serializers unit-tested) and thin route handlers; new error codes in `src/server/errors.ts`.
- Tests: 53 new unit tests; `tests/api/walls.test.ts` live HTTP tests (39, including race tests found by the branch review) with throwaway students removed afterwards.
## 2026-12-19 — Layout: full-width pages, collapsible sidebar (D-217)

- Signed-in pages fill the content area; the desktop sidebar collapses to icons with an arrow button (remembered per browser).
- Fixes: signup upload icon centred; admin table stays visible beside the user detail on desktop; emails wrap at the @.

## 2026-12-19 — T-15 Admin: users, voucher view, ban/unban

- `GET /api/admin/users`, `GET /api/admin/users/{id}` (60 s signed voucher URL), `POST …/ban` and `…/unban` (ModerationAction recorded). Admin only: students get 403, no session 401 (AC24).
- S20 screen: search by name or email, status filter (active, banned, reported), table on desktop with the detail panel beside it, list then detail on phone, voucher image or PDF link, ban confirm, banned state with Unban, toast, loading, empty and error states (D-216).
- A user banned while signed in is signed out on their next page and sees the S02 suspended message (AC22).
- Tests: 7 live API tests, 11 component and format tests, a login test, and the J6 ban e2e (two browsers, axe).

## 2026-12-19 — T-10 Trip planner data (in review, not field-verified)

- Trip seed data for Gulshan-e-Iqbal, Gulistan-e-Jauhar and Nazimabad: 9 KU point routes, the NIPA shuttle and 10 DAR Lab buses (`prisma/seed/trip/*.json`, generator `generate_seed.py`). Loader `prisma/seed/trip.ts`, run from `prisma/seed.ts`; it invents no values and lists what it skips (D-230).
- Stop coordinates from OpenStreetMap for 9 stops (ODbL); Silver Jubilee Gate moved to a provisional reference because the old point was off campus. Ride minutes recalculated, still estimates. Silver Jubilee Gate to UBIT walk is an 18 min spec estimate (D-231).
- `NOTICE` with DAR Lab (CC BY 4.0) and OpenStreetMap (ODbL) credits. Docs `TRIP_DATA_SOURCES.md`, `TRIP_CAMPUS_SURVEY.md`. New Q-39 (bus direction).
- Tests: 13 trip data checks in `tests/unit/trip-seed-data.test.ts` (281 unit tests in all). Trip-only seed: 27 stops, 20 routes, 73 route stops, 1 walk, 3 areas.
- Pending: 25 stop coordinates, timed campus walks, official KU point fares and times, bus fares, bus directions.

## 2026-12-19 — T-07 People: batchmates and Discover

- `GET /api/people`, `GET /api/batch/members`, `GET /api/people/{id}`: name, department, batch + `relation` and `conversationId`; blocked people never listed (AC14). S13 Discover (search, department and batch filters, message request dialog, request sent toast, daily limit, cooldown, no results, before searching) and S07 Batchmates with the batch header (D-215).
- Fix: avatar link accessible name now contains its visible initials (axe, WCAG 2.5.3).
- Tests: 9 live API tests (AC14 both ways, AC16 fields, relations, filters, paging, batch members); 8 component tests; e2e: request sent from Discover in the two-browser messaging flow, axe on S07 and S13. Totals: unit/component 268, `test:api` 47, e2e 34.
## 2026-12-19 — T-04 App shell and T-09 Messaging UI

- T-04: app shell for students, admin and visitors (sidebar from 960 px, tab bar below, Messages badge with the real pending count, offline state), S01 landing, S18 More, S19 coming soon (6 modules), S23 404/500, S25 no-access (students on admin pages), labelled placeholders for pages owned by later tasks (D-213).
- T-09: S11 inbox (Chats / Requests with count), S12 chat (live delivery via Realtime, optimistic send, retry, accept, decline, block dialog, waiting, blocked and closed states), `Dialog` component (D-214).
- Fix (T-08 code): messaging transactions timed out (Prisma P2028) on slow links to the database; limit raised. Error logs include the error code.
- Tests: unit/component 257; e2e 32 (phone + desktop; AC24, AC25, two-browser AC10–AC14 with AC12 timed). New Q-35, Q-36.
## 2026-12-19 — T-08 Messaging API

- Message requests, mutual auto-accept, accept, silent decline with 7-day cooldown, block/unblock with silent failure to the blocker, 20 requests per Karachi day, messages in accepted chats only, inbox tabs, pending-request count (API_CONTRACTS §4 confirmed, D-212). Q-30 resolved.
- Tests: 34 rule unit tests; 17 live API tests covering AC10, AC11, AC13, AC14, AC15, BR-005, BR-007, and Realtime delivery to the other participant in under 3 s.

## 2026-12-18 — T-03 Auth (with the first part of T-01)

- Merged as PR #3. Password reset checked live afterwards (email link → S24 → new password; reused link → expired). Supabase does not email `@example.com` addresses, so demo accounts cannot reset.

- Auth API: signup (one multipart request, voucher type checked from its bytes, rollback on failure), login, demo login (Admin behind `DEMO_LOGIN_ADMIN_ENABLED`, Q-26), logout, forgot/reset password via `/auth/callback`, `GET /api/me`, `GET /api/structure`. `src/proxy.ts` refreshes the session and applies the route-table redirects (D-207…D-209). Contracts confirmed in API_CONTRACTS.
- Design tokens as CSS variables + Tailwind utilities with a drift test; approved `kc-` component CSS; fonts via `next/font`; React components Button, TextField/SelectField, Notice, Identity, BatchStamp, Stepper, PublicShell, Icon (D-210, COMPONENT_LIBRARY "Implemented in code").
- Screens S02 Log in (with demo panel), S03 Sign up (3 steps, upload progress, cancel, success), S04 Forgot password, S24 Set new password, all states, phone and desktop (D-211).
- Tests: 188 unit/component tests; `npm run test:api` live HTTP tests (21); e2e 18 (axe on every auth page, keyboard path, expired link, AC1 signup and AC3 demo sign-in against the real project when `.env.local` exists).
- New open questions Q-32 (48 vs 44 px controls), Q-33 (demo department names), Q-34 (batchmate counts).

## 2026-12-18 — T-02 Database, RLS and seed

- Supabase project (Mumbai). Prisma 7.10.1 schema for all spec §15 entities with snake_case naming (Q-31); 3 migrations: tables, security (RLS everywhere, browser writes denied, own-accepted-messages read, CHECK constraints, private `vouchers` bucket with BR-024 limits, Realtime on `messages`), messages read grant fix.
- Server helpers: `toPublicUser` (BR-003), `requireStudent`/`requireAdmin` with banned check (BR-015, AC24), `ApiError` error bodies, Prisma client (pg adapter), Supabase server/browser/admin clients.
- Idempotent seed: structure data (Q-11), demo students and the admin account (passwords from env, Q-08), sample wall content (MOCK).
- Tests: 18 new unit tests; `npm run test:db` live-database suite (RLS, grants, storage, seed idempotency).
- Docs: DECISIONS D-204…D-206, SETUP_GUIDE (pooler URLs, migration workflow), `.env.example` hints, API_CONTRACTS (admin PublicUser, Proposed).

## 2026-12-18 — T-00 Bootstrap

- Scaffolded Next.js 16.5.3 (TypeScript strict, Tailwind CSS 4, ESLint, App Router, `src/`) and merged it into the repo; handoff docs unchanged. Starter page replaced with a placeholder (landing page is T-04).
- Added scripts `lint`, `typecheck`, `test`, `test:watch`, `test:e2e`, `build`; Vitest 4 + React Testing Library smoke test; Playwright smoke test at 390 px and 1280 px; `@axe-core/playwright` installed for T-19.
- Added CI workflow (lint, typecheck, unit tests, build, e2e) on pull requests and pushes to `main`.
- Approved Q-16, Q-17, Q-20, Q-23 defaults (D-200); recorded versions and the npm 11 requirement (D-201) and the kept `AGENTS.md` (D-202).
- Merge rights recorded (D-203): lead dev merges all PRs and may self-merge their own; GIT_WORKFLOW updated.
- README: Development section. CLAUDE.md: note on Next.js 16 docs in `node_modules/next/dist/docs/`. PROGRESS: blocker B-1 cleared (repository exists).

## 2026-12-17 — Handoff package v1.1

- Project owner accepted the recommended defaults for the 8 High open questions (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26); recorded as D-019. Blocker B-2 cleared. Updated OPEN_QUESTIONS, DECISIONS, PROGRESS, ARCHITECTURE, API_CONTRACTS, INTEGRATION_GUIDE, COMPONENT_LIBRARY, S25 spec, assets README and T-12.

## 2026-12-17 — Handoff package v1.0

- Created the developer handoff package from the approved spec v1.0, design system and 23 approved screens.
- Exported 166 full-page PNG references (desktop 1280 px and phone 390 px at 2×, every drawn state) by rendering the approved prototypes in headless Chrome.
- Saved the 46 approved prototype boards (HTML), canvas metadata and generator scripts as reference sources.
- Added design tokens JSON, design-system copy, 21 SVG icons, wordmark reference and font licences.
- Added docs (requirements FR-001…FR-041, NFRs, business rules BR-001…BR-026, roles, flows, architecture, proposed API and database, decisions, 25 open questions), development guides and tasks T-00…T-20.
- Recorded design contradictions and gaps without changing approved designs (see docs/OPEN_QUESTIONS.md).
- Independent review (36 findings) applied: bootstrap steps for a non-empty repo, demo-admin risk (Q-26), snake_case DB naming for Realtime/RLS (Q-31), copy mismatches (Q-27, Q-28, Q-29), re-request handling (Q-30), IN REVIEW vs DONE, per-developer session handoff, priorities aligned (T-13, T-14, T-19 → P0), phase names, dependency fixes, dated schedule removed.
- No production code. No endpoints, database or deployment exist.
