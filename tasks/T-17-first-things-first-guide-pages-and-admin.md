# T-17 · First things first: guide pages and admin editor

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase C If time allows |
| Priority | P2 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-04, T-15 (admin shell) |
| Parallel / sequential | Parallel; lowest priority |
| Suggested owner | Any member + content writers (suggestion only; the team assigns) |
| Screens | S15, S16, S22 |

## Objective
Publish team-written guide pages and let the admin manage them.

## Scope
Public index and page, admin CRUD with Markdown body, seed initial pages covering spec F8: walking from Silver Jubilee Gate and Maskan Gate to each seeded department, the best-known canteens and what to eat there, and other day-one basics.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
screen-specs S15/S16/S22, Q-15, Q-21 (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/app/(public)/guide/*`, `src/app/admin/guide/*`, `src/app/api/guide/*`, `src/app/api/admin/guide/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Resolve Q-15/Q-21.
- [ ] **Step 2:** API tests (admin-only writes).
- [ ] **Step 3:** Build pages; sanitize rendering (no raw HTML).
- [ ] **Step 4:** Write content with the team.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] Visitors can read; only admin edits (AC24).

## Tests
API + component. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Campus map; full canteen menus with prices (Phase 2). Canteen guide pages ARE in scope.
