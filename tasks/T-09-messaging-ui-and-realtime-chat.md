# T-09 · Messaging UI and Realtime chat

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase B Features |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-04, T-08 |
| Parallel / sequential | Can start on mocks parallel to T-08 |
| Suggested owner | Frontend member (suggestion only; the team assigns) |
| Screens | S11, S12, S13 (composer), S07 (actions) |

## Objective
Build inbox and chat with live delivery under 3 seconds.

## Scope
Inbox tabs, request banner actions, chat thread, optimistic send + retry, block dialog, Realtime subscription via browser Supabase client, header badge wired to real count.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S11/S12/S13, design/INTERACTION_GUIDELINES.md, docs/DATABASE_REQUIREMENTS.md (naming, RLS), Q-02, Q-04, Q-18, Q-27, Q-31 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(app)/messages/*`, `src/features/messaging/*`, `src/lib/supabase/browser.ts`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Resolve Q-02 and Q-04 with the team.
- [ ] **Step 2:** Component tests: composer disabled while pending; failed bubble shows retry.
- [ ] **Step 3:** E2E J1 steps 4–5 with two browser contexts; assert message visible in the other context within 3 s (AC12).
- [ ] **Step 4:** Visual comparison.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC10–AC14 end to end; AC12 measured.
- [ ] Badge shows real pending count.

## Tests
Component + two-context e2e. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Images, read receipts, typing indicators.
