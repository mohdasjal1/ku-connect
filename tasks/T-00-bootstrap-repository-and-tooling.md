# T-00 · Bootstrap repository and tooling

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase A Foundation |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | — |
| Parallel / sequential | Sequential (first) |
| Suggested owner | Any one member (lead) (suggestion only; the team assigns) |
| Screens | — |

## Objective
Create the Next.js + TypeScript + Tailwind project with lint, typecheck, test and build scripts, so every later task has a working base.

## Scope
Create app (App Router, TS strict, Tailwind, ESLint) in a scratch folder and merge it into the repository that already holds this handoff package; Prettier and test runners only after approval (Q-16); keep the existing `.env.example`; CI workflow running lint/typecheck/(test)/build.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
development/SETUP_GUIDE.md, development/CODING_STANDARDS.md, docs/ARCHITECTURE.md (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`package.json`, `tsconfig.json`, Tailwind config/CSS, `.eslintrc`/`eslint.config.*`, `.github/workflows/ci.yml`, `.env.example`, `README.md`, `CLAUDE.md`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Confirm the team approved the test tooling in Q-16; if not, set up lint/typecheck/build only and log the gap.
- [ ] **Step 2:** Scaffold with the official Next.js CLI into a sibling scratch folder (e.g. `../ku-connect-scaffold`; TypeScript, Tailwind, ESLint, App Router, `src/` dir), because the CLI refuses a folder that already has files. Record exact versions in DECISIONS.md.
- [ ] **Step 3:** Enable `strict` in tsconfig; add scripts `lint`, `typecheck` (`tsc --noEmit`), `test`, `test:e2e`, `build`.
- [ ] **Step 4:** If Q-16 is approved: add one smoke unit test and one Playwright smoke test that loads `/`. Prettier also needs approval.
- [ ] **Step 5:** Add CI running install, lint, typecheck, test, build on pull requests.
- [ ] **Step 6:** Move the scaffold's files (`package.json`, lockfile, `src/`, `public/`, config files) into the repo root. Do not overwrite README.md, CLAUDE.md, .gitignore or .env.example: merge the scaffold's .gitignore lines into ours, keep our README (add a short "Development" section) and reconcile any CLAUDE.md/AGENTS.md the CLI created. Delete the scratch folder.
- [ ] **Step 7:** Run all scripts locally; paste outputs in the PR.
- [ ] **Step 8:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 9:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] `npm run lint`, `typecheck`, `build` pass on a clean clone; `test` and `test:e2e` pass too if Q-16 was approved (otherwise the gap is logged in PROGRESS).
- [ ] CI runs on PRs and is green.
- [ ] No secrets committed; `.env.example` has names only.
- [ ] Handoff docs still present and unchanged under `docs/`, `design/`, `development/`, `tasks/`.

## Tests
Smoke unit test; Playwright smoke test of `/`. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Any feature UI, database, auth.
