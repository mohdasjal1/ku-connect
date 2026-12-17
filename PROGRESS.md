# Progress

Single source of truth for status. Update after every task and before every compaction (see [`CLAUDE.md`](CLAUDE.md) §4–5). Statuses: `NOT STARTED`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE` (DONE only when acceptance criteria are verified with evidence).

Parallel-safe editing: each developer edits **only their own task rows** and adds entries to the logs (append, newest last). See [`development/GIT_WORKFLOW.md`](development/GIT_WORKFLOW.md#updating-progress-without-conflicts).

## 1. Project status

| | |
|---|---|
| Phase | Pre-development complete; development **not started** |
| Last updated | 2026-12-17 (handoff package created) |
| Repository | Not created yet (no Git/GitHub repo exists) |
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
| T-00 | Bootstrap repository and tooling | NOT STARTED | — | — | — |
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

None. **Next:** T-00 (bootstrap). In parallel, the trip planner owner can start T-10 research (no code needed).

## 5. In progress

None.

## 6. Upcoming (next 3)

1. T-00 Bootstrap repository and tooling.
2. T-01 Design tokens and components ∥ T-02 Database, RLS and seed.
3. T-03 Auth.

## 7. Blockers

| ID | Blocker | Affects | Needed from |
|---|---|---|---|
| B-1 | No repository exists yet | All tasks | Team creates the GitHub repo and pushes this package (authorised human action) |
| B-2 | ~~Open questions marked High (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26)~~ | — | **Resolved 2026-12-17**: defaults approved (D-019) |
| B-3 | Member assignment (Q-19) | Ownership columns | Team |

## 8. Known bugs and technical debt

None in code (no code yet). Design-level issues are listed in `docs/OPEN_QUESTIONS.md` §A.

## 9. Recent decisions

See [`docs/DECISIONS.md`](docs/DECISIONS.md). Latest: D-016 … D-018 (design system, light mode, screen approval) and recommendations D-100 … D-105 (including the Point 9 label correction).

## 10. Verification status

| Check | Status |
|---|---|
| Lint / typecheck / tests / build | Not applicable yet (no code) |
| Handoff package links and files | Audited on 2026-12-17 (see `CHANGELOG.md`) |
| Screen exports | 166 PNGs rendered from approved prototypes on 2026-12-17 |

## 11. Session handoff

One sub-entry per developer (`### T-XX (name)`). Each developer overwrites only their own sub-entry.

### Handoff package (2026-12-17)

**Last session (2026-12-17, handoff generation):** Created this package from the approved spec, design system and screen prototypes. No production code written.
**Unfinished:** Nothing in the package. Open questions await team answers.
**Next step:** Create the GitHub repository (human), copy this package in, then start T-00 following `tasks/T-00-bootstrap-repository-and-tooling.md`.
**Pending verification:** Group 5 screens (S17–S23) were never visually checked in the Claude viewer before approval; the exported PNGs were produced in headless Chrome and look correct, but a human should skim them once.
