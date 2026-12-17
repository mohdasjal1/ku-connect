# T-08 · Messaging API: requests, accept, decline, block, limits

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-02, T-03 |
| Parallel / sequential | Parallel with T-05, T-07 |
| Suggested owner | Backend member (suggestion only; the team assigns) |
| Screens | S11, S12, S13 (data) |

## Objective
Implement Instagram-style requests and 1-to-1 messaging with all rules.

## Scope
Create request (one message), mutual auto-accept, accept, decline (7-day cooldown, silent), block/unblock (silent failure to blocker), daily limit 20, send message (accepted only), inbox lists, pending count, Realtime-ready inserts.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
API §4, BR-004…BR-008, BR-023, Q-14, Q-27, Q-28, Q-30 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/api/conversations/*`, `src/app/api/blocks/*`, `src/server/rules/messaging.ts`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Unit tests for rules: canRequest (cooldown, limit, block), mutualRequest, canSend.
- [ ] **Step 2:** API tests for AC10, AC11, AC13, AC14, AC15 and BR-005, BR-007 silent failure.
- [ ] **Step 3:** Implement; define day boundary for the limit (Asia/Karachi midnight, Rec.) and how a request after the cooldown reuses a DECLINED conversation (Q-30); record both.
- [ ] **Step 4:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 5:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC10, AC11, AC13, AC14, AC15 pass at API level.
- [ ] BR-005 and BR-007 behave as specified.

## Tests
Rule unit tests + API integration tests. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Realtime UI (T-09).
