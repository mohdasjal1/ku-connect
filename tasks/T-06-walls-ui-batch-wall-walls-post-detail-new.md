# T-06 · Walls UI: batch wall, walls, post detail, new/edit post

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-04, T-05 (or mocks of its contract) |
| Parallel / sequential | Can start on mocks in parallel with T-05 |
| Suggested owner | Frontend member (suggestion only; the team assigns) |
| Screens | S06, S08, S09, S10, S25 |

## Objective
Build the wall screens exactly as designed, wired to the walls API.

## Scope
S06 wall tab, S10 general/department switch with search and sort, S08 thread (two levels, accept, menu, report, delete rules), S09 new/edit, optimistic votes, no-access state, all states.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S06/S08/S09/S10, design/INTERACTION_GUIDELINES.md, Q-03, Q-06d, Q-06e, Q-12 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(app)/batch/page.tsx`, `src/app/(app)/walls/*`, `src/app/(app)/posts/*`, `src/features/walls/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Component tests: PostCard hides vote on own content; accept button only for asker on question; delete disabled with accepted answer.
- [ ] **Step 2:** Build pages with every drawn state; use typed API client.
- [ ] **Step 3:** E2E J3 (ask, reply, upvote, accept, points).
- [ ] **Step 4:** Visual comparison against references at 390 and 1280.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC4–AC9 pass end to end.
- [ ] Matches references except listed open questions.

## Tests
Component + e2e J3 + visual comparison. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Home previews (T-13).
