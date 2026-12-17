# T-10 · Trip planner data research and seed

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-02 (schema) |
| Parallel / sequential | Starts day 1 in parallel (research needs no code) |
| Suggested owner | Trip planner owner (spec: one member) (suggestion only; the team assigns) |
| Screens | S14 (data) |

## Objective
Collect and seed real transport data for 2 or 3 areas with sources and last-checked dates.

## Scope
Choose areas; enter the 9 June 2025 point routes (morning pickup 7:15–7:45 AM, campus arrival before 8:30 AM, return from 1:30 PM, Monday to Friday, fare "to be confirmed" (reported PKR 10–20), all via NIPA to Silver Jubilee Gate); verify W-11, D-7 etc. in the DAR Lab dataset (CC BY 4.0, attribute); survey chingchi hops; walking times from Silver Jubilee Gate and Maskan Gate to seeded departments; areas with aliases and centre; engine constants (Q-09).

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
docs/DATABASE_REQUIREMENTS.md (seed table), spec §5, §17, Q-09, Q-11, Q-25 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`prisma/seed/trip/*.json|csv`, `prisma/seed/trip.ts`, `docs/TRIP_DATA_SOURCES.md` (new, Rec.).
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Record chosen areas and constants in DECISIONS.md.
- [ ] **Step 2:** Write data files with source + lastChecked on every route and walk.
- [ ] **Step 3:** Write a validation test: every route/walk has source and lastChecked; every RouteStop sequence is ordered; every seeded department has a gate walk or is flagged.
- [ ] **Step 4:** Seed and spot-check three journeys by hand.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] 2–3 areas seeded with full door-to-department paths.
- [ ] Every leg has source and last-checked date (BR-017).
- [ ] Data licence attribution recorded.

## Tests
Data validation test. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Whole-city coverage.
