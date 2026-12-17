# T-12 · Trip planner UI, map and saved home

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-04, T-11 (or mocks), Q-10 decision |
| Parallel / sequential | Parallel with T-11 on mocks |
| Suggested owner | Trip planner owner or frontend member (suggestion only; the team assigns) |
| Screens | S14 |

## Objective
Build the trip planner screen with options, legs, sources and a map, for visitors and students.

## Scope
Form (area autocomplete, pin drop, department, direction), option cards with RouteLegs, map with pin and path, save/remove, visitor save prompt, all drawn states plus undesigned notices.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S14, Q-06c, Q-06f, Q-10 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(public)/trip/page.tsx` (shared by visitors and students), `src/features/trip/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Install Leaflet and use OpenStreetMap tiles with attribution (Q-10 approved, D-019). Follow the OSM tile usage policy.
- [ ] **Step 2:** Component tests: RouteLeg shows source line always and 'may have changed' only when stale.
- [ ] **Step 3:** E2E J4 and J5.
- [ ] **Step 4:** Visual comparison at 390 and 1280.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC18–AC21 end to end.
- [ ] Matches references, except visitor chrome, which follows Q-06c (public header) rather than the Visitor PNG.

## Tests
Component + e2e. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Live traffic, real-time bus positions.
