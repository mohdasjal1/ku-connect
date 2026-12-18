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
| T-02 | Database schema, RLS policies and seed | NOT STARTED | — | — | — |
| T-03 | Auth: signup, login, demo accounts, password reset | NOT STARTED | — | — | — |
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

T-02 Database (branch `feat/T-02-database`), lead dev. Then T-03 (auth and seeded admin). Teammates can start T-01 and T-10 now.

## 5. In progress

T-02 (blocked on B-4 for anything that needs the real database).

## 6. Upcoming (next 3)

1. T-00 Bootstrap repository and tooling.
2. T-01 Design tokens and components ∥ T-02 Database, RLS and seed.
3. T-03 Auth.

## 7. Blockers

| ID | Blocker | Affects | Needed from |
|---|---|---|---|
| B-1 | ~~No repository exists yet~~ | — | **Resolved 2026-12-18**: repository exists with the handoff package on `main` |
| B-4 | Supabase project not created yet | T-02, T-03 | Lead dev creates the free project (SETUP_GUIDE §3) and shares keys privately |
| B-2 | ~~Open questions marked High (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26)~~ | — | **Resolved 2026-12-17**: defaults approved (D-019) |
| B-3 | Member assignment (Q-19) | Ownership columns | Team |

## 8. Known bugs and technical debt

None in code (no code yet). Design-level issues are listed in `docs/OPEN_QUESTIONS.md` §A.

## 9. Recent decisions

See [`docs/DECISIONS.md`](docs/DECISIONS.md). Latest: D-016 … D-018 (design system, light mode, screen approval) and recommendations D-100 … D-105 (including the Point 9 label correction).

## 10. Verification status

| Check | Status |
|---|---|
| Lint / typecheck / tests / build | Passing on `main` (locally and in CI, PR #1, 2026-12-18) |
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
**Next step:** Owner creates the Supabase project (SETUP_GUIDE §3; blocker B-4). Then T-02 on `feat/T-02-database` from `main` after T-00 merges: read docs/DATABASE_REQUIREMENTS.md, write failing `toPublicUser` tests first. Teammates: T-01 (tokens and components) can start once T-00 is on `main`; T-10 research can start now.
**Open questions raised:** None new. Q-19 (who owns which lane) still pending.
