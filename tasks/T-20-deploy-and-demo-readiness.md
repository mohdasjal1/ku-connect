# T-20 · Deploy and demo readiness

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase D Hardening |
| Priority | P0 |
| Complexity | S (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-18, T-19 (and all P0 features) |
| Parallel / sequential | Sequential (last) |
| Suggested owner | Lead (suggestion only; the team assigns) |
| Screens | All |

## Objective
Ship a stable demo for 21 December with seeded data and a run sheet.

## Scope
Vercel production deploy (team-authorised), env vars set in Vercel, fresh seed on demo database, demo run sheet following J1–J7, Supabase un-pause check, disable demo-login after evaluation.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
development/SETUP_GUIDE.md (deploy), spec §5 (Supabase pause), Q-26 (demo admin), Q-29 (demo reset copy) (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`docs/DEMO_RUNBOOK.md` (new).
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Get explicit team approval to deploy.
- [ ] **Step 2:** Deploy; run smoke e2e against production URL.
- [ ] **Step 3:** Walk J1–J7 manually with two devices; record results.
- [ ] **Step 4:** Open Supabase dashboard the day before and the morning of the demo.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] All P0 AC pass on the deployed site; run sheet written; rollback plan noted.

## Tests
Smoke e2e against deploy; manual journeys. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Public launch.
