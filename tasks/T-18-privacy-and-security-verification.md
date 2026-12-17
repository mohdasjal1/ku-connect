# T-18 · Privacy and security verification

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase D Hardening |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-05, T-08, T-11, T-15 |
| Parallel / sequential | Sequential near the end (can start per feature) |
| Suggested owner | Any member not the feature author (suggestion only; the team assigns) |
| Screens | All |

## Objective
Prove no student can see another's email, voucher or home location, and no browser write is possible.

## Scope
Automated response-scan test over every student-facing API (fails if `email`, `voucher`, `lat`, `lng`, `filePath` of another user appears), RLS tests rerun on the demo project, secret scan of repo and client bundle, admin route guard tests.

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
AC16, AC17, development/CODING_STANDARDS.md#security, development/TESTING_GUIDE.md (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`tests/security/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Write the response scanner and run it against seeded data.
- [ ] **Step 2:** Run RLS tests against the demo project.
- [ ] **Step 3:** Search the built client bundle for service-role key and passwords.
- [ ] **Step 4:** Fix findings in their owning feature branch.
- [ ] **Step 5:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 6:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] AC16 and AC17 proven with test output.
- [ ] No secret in repo or client bundle.

## Tests
Security test suite. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Penetration testing.
