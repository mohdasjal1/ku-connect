# T-19 · Responsive, accessibility and visual QA

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase D Hardening |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | All UI tasks |
| Parallel / sequential | Per screen as each lands |
| Suggested owner | Any member not the feature author (suggestion only; the team assigns) |
| Screens | All |

## Objective
Confirm every screen works at 360 px and desktop, passes accessibility checks, and matches references.

## Scope
Playwright screenshots at 360/390/1280 for every state reachable with seed data; axe scans; keyboard walkthrough; cross-browser smoke (Chrome, Safari iOS, Firefox).

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
development/TESTING_GUIDE.md (per-screen checklist), design/RESPONSIVE_GUIDELINES.md (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`tests/e2e/visual/*`, `tests/e2e/a11y/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Run the per-screen checklist for each screen; log issues as tasks.
- [ ] **Step 2:** Attach screenshot pairs (reference vs build) to PROGRESS.md evidence.
- [ ] **Step 3:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 4:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC26 for all pages; no serious/critical axe issues; visual differences documented or fixed.

## Tests
Visual + a11y suites. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Dark mode.
