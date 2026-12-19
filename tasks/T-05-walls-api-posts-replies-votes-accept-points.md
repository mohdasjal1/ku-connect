# T-05 · Walls API: posts, replies, votes, accept, points, search, report

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | IN REVIEW (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-02, T-03 |
| Parallel / sequential | Parallel with T-07, T-08, T-10, T-11 |
| Suggested owner | Backend member (suggestion only; the team assigns) |
| Screens | S06, S08, S09, S10 (data) |

## Objective
Implement the shared wall system for batch, department and general walls with every rule enforced server-side.

## Scope
List with sort/search/tag/pagination, create/edit/delete posts, replies (2 levels), vote toggle, accept/change accepted reply with points, report once, removed-user display, admin read-all.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
docs/API_CONTRACTS.md §2, BR-009…BR-014, BR-016, BR-019…BR-022 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/api/walls/*`, `src/app/api/posts/*`, `src/app/api/replies/*`, `src/app/api/votes/route.ts`, `src/app/api/reports/route.ts`, `src/server/rules/walls.ts`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [x] **Step 1:** Write unit tests for pure rules: canAccessWall, canVote, canAccept, canDelete (accepted answer), pointsDelta.
- [x] **Step 2:** Write API tests for each AC (AC4–AC9) and BR-012/013/014.
- [x] **Step 3:** Implement rules, then routes.
- [x] **Step 4:** Make points updates transactional (vote/unvote, accept/change).
- [x] **Step 5:** Record any contract change in API_CONTRACTS.md (move to Confirmed).
- [x] **Step 6:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [x] **Step 7:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review). _Committed on `feat/T-05-walls-api`; push and PR wait for the user's approval._

## Acceptance criteria
- [x] AC4–AC9 pass at API level.
- [x] BR-012, BR-013, BR-014 enforced.
- [x] Responses contain only PublicUser for authors.

## Tests
Rule unit tests; API integration tests. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
UI (T-06).
