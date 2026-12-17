# T-11 · Trip planner engine API

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-02; real data from T-10 for final verification |
| Parallel / sequential | Parallel with T-10 using fixture data |
| Suggested owner | Trip planner owner (suggestion only; the team assigns) |
| Screens | S14 (data) |

## Objective
Compute up to 3 ranked door-to-department options from the cached graph.

## Scope
Graph build + cache, nearest-stop/area resolution, Dijkstra (+ k-shortest for 3 options), ranking, fares, stale flag, not-covered response with gate walk, direction reversal, saved home endpoints.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
docs/ARCHITECTURE.md §6, API §5, BR-017, BR-018, BR-025 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/server/trip/graph.ts`, `src/server/trip/search.ts`, `src/app/api/trip/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Unit tests on a small fixture graph: shortest path, change penalty, ranking ties (fewest changes), reverse direction, stale flag (≤2024-12 true, 2025-06 false), not covered.
- [ ] **Step 2:** Implement graph build and search.
- [ ] **Step 3:** API tests: AC18–AC21; saved home readable only by owner (BR-018).
- [ ] **Step 4:** Measure: plan request under 500 ms on seeded data (Rec.).
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC18, AC19, AC20, AC21 at API level.
- [ ] Point legs show the pickup window (7:15–7:45 AM to KU; return from 1:30 PM for KU to home) and fare "to be confirmed".
- [ ] Home location never in any other user's response.

## Tests
Algorithm unit tests + API tests. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Map rendering (T-12).
