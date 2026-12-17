# T-04 · App shell, navigation, More, coming soon, errors, no-access

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase A Foundation |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-01 (public pages); T-03 (signed-in shell) |
| Parallel / sequential | Public pages (S01, S19 layout, S23) can start right after T-01; signed-in shell after T-03. Parallel with T-05, T-08, T-10, T-11 |
| Suggested owner | Frontend member (suggestion only; the team assigns) |
| Screens | S01, S18, S19, S23, S25; shell on all |

## Objective
Give every page the approved shell (tab bar / sidebar / top bar with Messages badge), and build Landing, More, Coming soon, error pages and the no-access state.

## Scope
Route groups and layouts (public, app, admin), active tab state, Messages badge (mock count until T-08, clearly labelled), Landing (S01), More (S18), Coming soon (S19) for 6 modules, 404/500/offline (S23), NoAccess component (S25), visitor public header.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
design/NAVIGATION_MAP.md, design/RESPONSIVE_GUIDELINES.md, screen-specs S01/S18/S19/S23/S25, Q-05, Q-06b, Q-06c (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(public)/layout.tsx`, `src/app/(app)/layout.tsx`, `src/app/admin/layout.tsx`, `src/app/page.tsx`, `src/app/(app)/more`, `src/app/(app)/soon/[feature]`, `src/app/not-found.tsx`, `src/app/error.tsx`, `src/components/ui/NoAccess.tsx`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Write e2e: every tab and More item opens a page, unbuilt modules show coming soon (AC25).
- [ ] **Step 2:** Implement layouts and navigation from references.
- [ ] **Step 3:** Implement Landing, More, Soon, errors, NoAccess.
- [ ] **Step 4:** Wire badge to a typed hook with a mock provider (label MOCK) until the messaging API exists.
- [ ] **Step 5:** Check 360 px and 1280 px against references.
- [ ] **Step 6:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 7:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC25 passes.
- [ ] Landing shows not-official note.
- [ ] Sidebar from 960 px, tab bar below (AC26 for these pages).

## Tests
E2E navigation; component tests for nav active states. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Feature content of Home/Walls/etc.
