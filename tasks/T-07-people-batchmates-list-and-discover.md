# T-07 · People: batchmates list and Discover

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-02, T-03, T-04; T-08 contract for the `relation` field (mock until T-08 is DONE) |
| Parallel / sequential | Parallel with T-05, T-08 |
| Suggested owner | Full-stack member (suggestion only; the team assigns) |
| Screens | S07, S13 |

## Objective
List batchmates and search all students, never showing blocked users or private data.

## Scope
`GET /api/batch/members`, `GET /api/people` with relation field, S07 and S13 pages (request composer UI can call T-08 API or a mock).

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S07/S13, API §3, BR-003, BR-007 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/api/batch/members`, `src/app/api/people`, `src/app/(app)/batch/members`, `src/app/(app)/discover`, `src/features/people/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** API tests: blocked both ways excluded (AC14); response has only PublicUser + relation.
- [ ] **Step 2:** Implement APIs and pages with all states.
- [ ] **Step 3:** E2E J2 part 1 (search Pharmacy, open composer).
- [ ] **Step 4:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 5:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC14 for lists and search.
- [ ] No email/voucher/home in responses (AC16 slice).

## Tests
API + component + e2e. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Sending requests logic (T-08).
