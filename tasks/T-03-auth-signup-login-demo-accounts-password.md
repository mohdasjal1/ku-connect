# T-03 · Auth: signup, login, demo accounts, password reset

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase A Foundation |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-01, T-02 |
| Parallel / sequential | Sequential (blocks all signed-in features) |
| Suggested owner | Backend + frontend pair (suggestion only; the team assigns) |
| Screens | S02, S03, S04, S24 |

## Objective
Let a visitor sign up in 3 steps and land in their batch, log in (including one-click demo accounts), and reset a password.

## Scope
Supabase Auth config (confirm email off, password min 8), signup API (multipart, voucher to private bucket, rollback on failure), login, demo-login behind `DEMO_LOGIN_ENABLED`, logout, forgot/reset, session refresh in `proxy.ts`, redirects, banned check, pages S02/S03/S04/S24.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S02/S03/S04/S24, docs/API_CONTRACTS.md §1, development/SETUP_GUIDE.md §3, BR-001, BR-015, BR-024, Q-06a, Q-07, Q-08, Q-20, Q-26, Q-29 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(public)/login|signup|forgot-password|reset-password/*`, `src/app/api/auth/*`, `src/proxy.ts`, `src/features/auth/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Confirm Q-07/Q-08/Q-20 decisions.
- [ ] **Step 2:** Write API tests: signup success; duplicate email 409; voucher type/size 400; banned login 403; demo-login 404 when flag off.
- [ ] **Step 3:** Implement signup/login/logout/demo/forgot/reset routes.
- [ ] **Step 4:** Build pages from screen specs with every drawn state.
- [ ] **Step 5:** E2E: visitor signs up in 3 steps and lands on My batch (AC1); each demo account signs in with one click (AC3).
- [ ] **Step 6:** Verify against references at 360/390/1280 px.
- [ ] **Step 7:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 8:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC1, AC2, AC3, AC22 (login part) pass.
- [ ] Voucher stored in private bucket only.
- [ ] No password or key appears in client bundles (search build output).

## Tests
API integration tests, component tests for forms, e2e signup + demo login. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Voucher verification; profile edits.
