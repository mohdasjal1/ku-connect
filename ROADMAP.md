# Roadmap

> Plan for Phase 1 of KU Connect. **Approved** inputs: scope, features, AC (docs/SPEC.md) and the build window **18–21 December 2026** (internal evaluation on the 21st). The task breakdown, order, priorities, complexity and suggested owners are a **Recommendation**. No per-task dates or member names are assigned (the team decides; spec open item). Status here mirrors [`PROGRESS.md`](PROGRESS.md), which is the single source of truth for status. This file is also the single source for task **dependencies**.

Priority (P-labels mean priority only): **P0** must ship for the 21st · **P1** should ship · **P2** only if time allows. Phases A–D are groupings. Complexity: S/M/L (see task files).

## Milestones

| Milestone | Exit criteria | Tasks |
|---|---|---|
| M0 Pre-development | Spec, design system, screens and this handoff package approved | Done (see PROGRESS) |
| M1 Foundation | Repo, tokens/components, DB + RLS + seed, auth, shell all DONE; a demo account can sign in and click every tab | T-00 … T-04 |
| M2 Core social | Walls, people, messaging, admin DONE: journeys J1, J2, J3, J6, J7 pass end to end | T-05 … T-09, T-15, T-16 |
| M3 Trip | Trip data, engine, UI DONE: J4, J5 pass | T-10 … T-12 |
| M4 Complete app | Home, Profile (and First things first if time) DONE | T-13, T-14, (T-17) |
| M5 Demo ready | Security, responsive/a11y QA, deploy, run sheet | T-18 … T-20 |

## Dependency graph

```
T-00 ─┬─ T-01 ─┬──────────── T-04 public pages (S01, S23)
      │        └─ T-03 ─┬─ T-04 signed-in shell ─┬─ T-06 (needs T-05) ──┐
      └─ T-02 ──────────┤                        ├─ T-07 (T-08 contract) ├─ T-13 ─┐
           │            │                        ├─ T-09 (needs T-08) ──┤        │
           │            │                        ├─ T-12 (needs T-11) ──┘        ├─ T-18 ─ T-19 ─ T-20
           │            ├─ T-05, T-08 (APIs, parallel)                           │
           │            ├─ T-14 (needs T-08, T-11)                               │
           │            └─ T-15 ─ T-16, T-17                                     │
           └─ T-10 (research can start day 1; seeding needs T-02) ─ T-11 ────────┘
```

**Sequential spine:** T-00 → (T-01 ∥ T-02) → T-03 → T-04 signed-in shell. Everything else fans out.  
**Parallel lanes after T-03:** walls (T-05/T-06), people + messaging (T-07/T-08/T-09), trip (T-10/T-11/T-12), admin (T-15/T-16). UI tasks may start on labelled mocks of the proposed contracts before their API task is DONE.

## Suggested team split (Recommendation only)

| Lane | Tasks | Notes |
|---|---|---|
| A · Foundation + walls frontend | T-00, T-01, T-04, T-06, T-13, T-19 | Owns shared components |
| B · Backend core | T-02, T-03, T-05, T-08, T-18 | Owns schema and API contracts |
| C · Trip planner owner | T-10, T-11, T-12 | Spec: one member owns trip planner |
| D · People, messaging UI, admin | T-07, T-09, T-14, T-15, T-16, T-17, T-20 | |

## Phase A Foundation

| ID | Title | Objective | Priority | Depends on | Screens | Key docs | Deliverables | Acceptance | Complexity | Suggested owner | Parallel? | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [T-00](tasks/T-00-bootstrap-repository-and-tooling.md) | Bootstrap repository and tooling | Create the Next.js + TypeScript + Tailwind project with lint, typecheck, test and build scripts, so every later task has a working base. | P0 | — | — | development/SETUP_GUIDE.md, development/CODING_STANDARDS.md, docs/ARCHITECTURE.md | `package.json`, `tsconfig.json`, Tailwind config/CSS, `.eslintrc`/`eslint.config.*`, `.github/workflows/ci.yml`, `.env.example`, `README.md`, `CLAUDE.md`. | `npm run lint`, `typecheck`, `build` pass on a clean clone; `test` and `test:e2e` pass too if Q-16 was approved (otherwise the gap is logged in PROGRESS).; CI runs on PRs and is green.; No secrets committed; `.env.example` has names only.; Handoff docs still present and unchanged under `docs/`, `design/`, `development/`, `tasks/`. | M | Any one member (lead) | Sequential (first) | NOT STARTED |
| [T-01](tasks/T-01-design-tokens-and-base-ui-components.md) | Design tokens and base UI components | Turn the approved tokens and the design-system components into reusable code so screens are assembled, not restyled. | P0 | T-00 | All (component previews in design/design-system/components/*/preview.html) | design/DESIGN_SYSTEM.md, design/DESIGN_TOKENS.json, design/COMPONENT_LIBRARY.md | `src/styles/tokens.css`, Tailwind config, `src/components/ui/*`, `src/app/(dev)/components/page.tsx`. | Every token in DESIGN_TOKENS.json available as CSS variable and Tailwind utility.; All listed components render every documented state.; Gallery visually matches design-system previews (screenshots attached to PR).; Focus ring, 44 px targets, reduced-motion respected. | M | Frontend member | Parallel with T-02 | NOT STARTED |
| [T-02](tasks/T-02-database-schema-rls-policies-and-seed.md) | Database schema, RLS policies and seed | Create the Supabase project, Prisma schema, migrations, RLS policies, private voucher bucket, and a seed with structure data and demo accounts. | P0 | T-00 | — (data for all) | docs/DATABASE_REQUIREMENTS.md, docs/ARCHITECTURE.md, docs/BUSINESS_RULES.md, docs/API_CONTRACTS.md (PublicUser shape), development/SETUP_GUIDE.md §3–4, docs/OPEN_QUESTIONS.md (Q-08, Q-11, Q-17, Q-26) | `prisma/schema.prisma`, `prisma/migrations/*`, `prisma/seed.ts`, `src/server/db.ts`, `src/server/auth.ts`, `src/server/serializers.ts`, `src/lib/supabase/*`. | Migrations apply cleanly to an empty database.; Anon/authenticated browser clients cannot write any table (AC17).; Message rows readable only by participants of their own conversations (AC17); restricting to accepted conversations is a Recommendation (ARCHITECTURE §5).; Seed creates demo accounts listed in S02 and structure data; re-running is safe.; No passwords or keys in the repo. | L | Backend member | Parallel with T-01 | NOT STARTED |
| [T-03](tasks/T-03-auth-signup-login-demo-accounts-password.md) | Auth: signup, login, demo accounts, password reset | Let a visitor sign up in 3 steps and land in their batch, log in (including one-click demo accounts), and reset a password. | P0 | T-01, T-02 | S02, S03, S04, S24 | screen-specs S02/S03/S04/S24, docs/API_CONTRACTS.md §1, development/SETUP_GUIDE.md §3, BR-001, BR-015, BR-024, Q-06a, Q-07, Q-08, Q-20, Q-26, Q-29 | `src/app/(public)/login|signup|forgot-password|reset-password/*`, `src/app/api/auth/*`, `src/proxy.ts`, `src/features/auth/*`. | AC1, AC2, AC3, AC22 (login part) pass.; Voucher stored in private bucket only.; No password or key appears in client bundles (search build output). | L | Backend + frontend pair | Sequential (blocks all signed-in features) | NOT STARTED |
| [T-04](tasks/T-04-app-shell-navigation-more-coming-soon-errors.md) | App shell, navigation, More, coming soon, errors, no-access | Give every page the approved shell (tab bar / sidebar / top bar with Messages badge), and build Landing, More, Coming soon, error pages and the no-access state. | P0 | T-01 (public pages); T-03 (signed-in shell) | S01, S18, S19, S23, S25; shell on all | design/NAVIGATION_MAP.md, design/RESPONSIVE_GUIDELINES.md, screen-specs S01/S18/S19/S23/S25, Q-05, Q-06b, Q-06c | `src/app/(public)/layout.tsx`, `src/app/(app)/layout.tsx`, `src/app/admin/layout.tsx`, `src/app/page.tsx`, `src/app/(app)/more`, `src/app/(app)/soon/[feature]`, `src/app/not-found.tsx`, `src/app/error.tsx`, `src/components/ui/NoAccess.tsx`. | AC25 passes.; Landing shows not-official note.; Sidebar from 960 px, tab bar below (AC26 for these pages). | M | Frontend member | Public pages (S01, S19 layout, S23) can start right after T-01; signed-in shell after T-03. Parallel with T-05, T-08, T-10, T-11 | NOT STARTED |

## Phase B Features

| ID | Title | Objective | Priority | Depends on | Screens | Key docs | Deliverables | Acceptance | Complexity | Suggested owner | Parallel? | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [T-05](tasks/T-05-walls-api-posts-replies-votes-accept-points.md) | Walls API: posts, replies, votes, accept, points, search, report | Implement the shared wall system for batch, department and general walls with every rule enforced server-side. | P0 | T-02, T-03 | S06, S08, S09, S10 (data) | docs/API_CONTRACTS.md §2, BR-009…BR-014, BR-016, BR-019…BR-022 | `src/app/api/walls/*`, `src/app/api/posts/*`, `src/app/api/replies/*`, `src/app/api/votes/route.ts`, `src/app/api/reports/route.ts`, `src/server/rules/walls.ts`. | AC4–AC9 pass at API level.; BR-012, BR-013, BR-014 enforced.; Responses contain only PublicUser for authors. | L | Backend member | Parallel with T-07, T-08, T-10, T-11 | NOT STARTED |
| [T-06](tasks/T-06-walls-ui-batch-wall-walls-post-detail-new.md) | Walls UI: batch wall, walls, post detail, new/edit post | Build the wall screens exactly as designed, wired to the walls API. | P0 | T-04, T-05 (or mocks of its contract) | S06, S08, S09, S10, S25 | screen-specs S06/S08/S09/S10, design/INTERACTION_GUIDELINES.md, Q-03, Q-06d, Q-06e, Q-12 | `src/app/(app)/batch/page.tsx`, `src/app/(app)/walls/*`, `src/app/(app)/posts/*`, `src/features/walls/*`. | AC4–AC9 pass end to end.; Matches references except listed open questions. | L | Frontend member | Can start on mocks in parallel with T-05 | NOT STARTED |
| [T-07](tasks/T-07-people-batchmates-list-and-discover.md) | People: batchmates list and Discover | List batchmates and search all students, never showing blocked users or private data. | P0 | T-02, T-03, T-04; T-08 contract for the `relation` field (mock until T-08 is DONE) | S07, S13 | screen-specs S07/S13, API §3, BR-003, BR-007 | `src/app/api/batch/members`, `src/app/api/people`, `src/app/(app)/batch/members`, `src/app/(app)/discover`, `src/features/people/*`. | AC14 for lists and search.; No email/voucher/home in responses (AC16 slice). | M | Full-stack member | Parallel with T-05, T-08 | NOT STARTED |
| [T-08](tasks/T-08-messaging-api-requests-accept-decline-block.md) | Messaging API: requests, accept, decline, block, limits | Implement Instagram-style requests and 1-to-1 messaging with all rules. | P0 | T-02, T-03 | S11, S12, S13 (data) | API §4, BR-004…BR-008, BR-023, Q-14, Q-27, Q-28, Q-30 | `src/app/api/conversations/*`, `src/app/api/blocks/*`, `src/server/rules/messaging.ts`. | AC10, AC11, AC13, AC14, AC15 pass at API level.; BR-005 and BR-007 behave as specified. | L | Backend member | Parallel with T-05, T-07 | NOT STARTED |
| [T-09](tasks/T-09-messaging-ui-and-realtime-chat.md) | Messaging UI and Realtime chat | Build inbox and chat with live delivery under 3 seconds. | P0 | T-04, T-08 | S11, S12, S13 (composer), S07 (actions) | screen-specs S11/S12/S13, design/INTERACTION_GUIDELINES.md, docs/DATABASE_REQUIREMENTS.md (naming, RLS), Q-02, Q-04, Q-18, Q-27, Q-31 | `src/app/(app)/messages/*`, `src/features/messaging/*`, `src/lib/supabase/browser.ts`. | AC10–AC14 end to end; AC12 measured.; Badge shows real pending count. | L | Frontend member | Can start on mocks parallel to T-08 | NOT STARTED |
| [T-10](tasks/T-10-trip-planner-data-research-and-seed.md) | Trip planner data research and seed | Collect and seed real transport data for 2 or 3 areas with sources and last-checked dates. | P0 | T-02 (schema) | S14 (data) | docs/DATABASE_REQUIREMENTS.md (seed table), spec §5, §17, Q-09, Q-11, Q-25 | `prisma/seed/trip/*.json|csv`, `prisma/seed/trip.ts`, `docs/TRIP_DATA_SOURCES.md` (new, Rec.). | 2–3 areas seeded with full door-to-department paths.; Every leg has source and last-checked date (BR-017).; Data licence attribution recorded. | L | Trip planner owner (spec: one member) | Starts day 1 in parallel (research needs no code) | NOT STARTED |
| [T-11](tasks/T-11-trip-planner-engine-api.md) | Trip planner engine API | Compute up to 3 ranked door-to-department options from the cached graph. | P0 | T-02; real data from T-10 for final verification | S14 (data) | docs/ARCHITECTURE.md §6, API §5, BR-017, BR-018, BR-025 | `src/server/trip/graph.ts`, `src/server/trip/search.ts`, `src/app/api/trip/*`. | AC18, AC19, AC20, AC21 at API level.; Point legs show the pickup window (7:15–7:45 AM to KU; return from 1:30 PM for KU to home) and fare "to be confirmed".; Home location never in any other user's response. | L | Trip planner owner | Parallel with T-10 using fixture data | NOT STARTED |
| [T-12](tasks/T-12-trip-planner-ui-map-and-saved-home.md) | Trip planner UI, map and saved home | Build the trip planner screen with options, legs, sources and a map, for visitors and students. | P0 | T-04, T-11 (or mocks), Q-10 decision | S14 | screen-specs S14, Q-06c, Q-06f, Q-10 | `src/app/(public)/trip/page.tsx` (shared by visitors and students), `src/features/trip/*`. | AC18–AC21 end to end.; Matches references, except visitor chrome, which follows Q-06c (public header) rather than the Visitor PNG. | L | Trip planner owner or frontend member | Parallel with T-11 on mocks | NOT STARTED |
| [T-13](tasks/T-13-home-dashboard.md) | Home dashboard | Show batch posts, pending requests, saved trip and department posts on one page. | P0 | T-06, T-09, T-12 (APIs T-05, T-08, T-11) | S05 | screen-specs S05, Q-05 | `src/app/(app)/home/page.tsx`, `src/features/home/*`. | F9 content present; states Default/New account/Loading match references. | S | Frontend member | After its data sources; can start on mocks | NOT STARTED |
| [T-14](tasks/T-14-profile-and-settings.md) | Profile and settings | Let a student manage name, one-time program change, saved home, blocked people, logout and account deletion. | P0 | T-03, T-08 (blocks), T-11 (saved home) | S17 | screen-specs S17, API §1, BR-002, BR-023, Q-14 | `src/app/(app)/profile/*`, `src/app/api/me/*`. | BR-002 and BR-023 enforced; states match references. | M | Full-stack member | Parallel with T-13 | NOT STARTED |
| [T-15](tasks/T-15-admin-users-voucher-view-ban-unban.md) | Admin: users, voucher view, ban/unban | Give the admin user search, details with voucher, and ban/unban. | P0 | T-03, T-04 | S20, S25 | screen-specs S20, API §7, BR-015 | `src/app/admin/users/*`, `src/app/api/admin/users/*`. | AC22, AC24. | M | Backend or full-stack member | Parallel with T-16 | NOT STARTED |
| [T-16](tasks/T-16-admin-reports-queue.md) | Admin: reports queue | Let the admin remove or dismiss reported posts and replies. | P0 | T-05, T-15 (admin shell) | S21 | screen-specs S21, API §7, BR-014, Q-01, Q-13 | `src/app/admin/reports/*`, `src/app/api/admin/reports/*`. | AC23, AC24. | S | Backend or full-stack member | Parallel with T-15 after shell | NOT STARTED |

## Phase C If time allows

| ID | Title | Objective | Priority | Depends on | Screens | Key docs | Deliverables | Acceptance | Complexity | Suggested owner | Parallel? | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [T-17](tasks/T-17-first-things-first-guide-pages-and-admin.md) | First things first: guide pages and admin editor | Publish team-written guide pages and let the admin manage them. | P2 | T-04, T-15 (admin shell) | S15, S16, S22 | screen-specs S15/S16/S22, Q-15, Q-21 | `src/app/(public)/guide/*`, `src/app/admin/guide/*`, `src/app/api/guide/*`, `src/app/api/admin/guide/*`. | Visitors can read; only admin edits (AC24). | M | Any member + content writers | Parallel; lowest priority | NOT STARTED |

## Phase D Hardening

| ID | Title | Objective | Priority | Depends on | Screens | Key docs | Deliverables | Acceptance | Complexity | Suggested owner | Parallel? | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [T-18](tasks/T-18-privacy-and-security-verification.md) | Privacy and security verification | Prove no student can see another's email, voucher or home location, and no browser write is possible. | P0 | T-05, T-08, T-11, T-15 | All | AC16, AC17, development/CODING_STANDARDS.md#security, development/TESTING_GUIDE.md | `tests/security/*`. | AC16 and AC17 proven with test output.; No secret in repo or client bundle. | M | Any member not the feature author | Sequential near the end (can start per feature) | NOT STARTED |
| [T-19](tasks/T-19-responsive-accessibility-and-visual-qa.md) | Responsive, accessibility and visual QA | Confirm every screen works at 360 px and desktop, passes accessibility checks, and matches references. | P0 | All UI tasks | All | development/TESTING_GUIDE.md (per-screen checklist), design/RESPONSIVE_GUIDELINES.md | `tests/e2e/visual/*`, `tests/e2e/a11y/*`. | AC26 for all pages; no serious/critical axe issues; visual differences documented or fixed. | M | Any member not the feature author | Per screen as each lands | NOT STARTED |
| [T-20](tasks/T-20-deploy-and-demo-readiness.md) | Deploy and demo readiness | Ship a stable demo for 21 December with seeded data and a run sheet. | P0 | T-18, T-19 (and all P0 features) | All | development/SETUP_GUIDE.md (deploy), spec §5 (Supabase pause), Q-26 (demo admin), Q-29 (demo reset copy) | `docs/DEMO_RUNBOOK.md` (new). | All P0 AC pass on the deployed site; run sheet written; rollback plan noted. | S | Lead | Sequential (last) | NOT STARTED |

## Changing the roadmap

Add or split tasks freely (keep IDs stable, use suffixes). Changing scope or priority of a P0 item needs team approval; log it in [`docs/DECISIONS.md`](docs/DECISIONS.md) and [`CHANGELOG.md`](CHANGELOG.md).
