# T-14 · Profile and settings

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-03, T-08 (blocks), T-11 (saved home) |
| Parallel / sequential | Parallel with T-13 |
| Suggested owner | Full-stack member (suggestion only; the team assigns) |
| Screens | S17 |

## Objective
Let a student manage name, one-time program change, saved home, blocked people, logout and account deletion.

## Scope
PATCH /api/me, program change once, delete account (Supabase admin delete + `deletedAt`, content as Removed user), unblock list, saved home edit/remove, all states.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S17, API §1, BR-002, BR-023, Q-14 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(app)/profile/*`, `src/app/api/me/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** API tests: second program change → 422 PROGRAM_LOCKED; delete account keeps posts as Removed user.
- [ ] **Step 2:** Build page with all states.
- [ ] **Step 3:** E2E: change program once, then locked.
- [ ] **Step 4:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 5:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] BR-002 and BR-023 enforced; states match references.

## Tests
API + e2e. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Email change, photo upload (never).
