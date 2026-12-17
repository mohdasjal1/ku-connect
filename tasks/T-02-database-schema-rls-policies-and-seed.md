# T-02 · Database schema, RLS policies and seed

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase A Foundation |
| Priority | P0 |
| Complexity | L (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-00 |
| Parallel / sequential | Parallel with T-01 |
| Suggested owner | Backend member (suggestion only; the team assigns) |
| Screens | — (data for all) |

## Objective
Create the Supabase project, Prisma schema, migrations, RLS policies, private voucher bucket, and a seed with structure data and demo accounts.

## Scope
Prisma schema from the proposed sketch (confirm and adjust), migrations, RLS SQL migration (deny all + Message select), Realtime publication for Message, Storage bucket `vouchers` (private), seed script (faculties, departments, programs, batches, demo users created via Supabase Admin API with passwords from env, sample wall content), server helpers `db.ts`, `auth.ts` (`getSessionUser`, `requireStudent`, `requireAdmin`), `serializers.ts` (`toPublicUser`).

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
docs/DATABASE_REQUIREMENTS.md, docs/ARCHITECTURE.md, docs/BUSINESS_RULES.md, docs/API_CONTRACTS.md (PublicUser shape), development/SETUP_GUIDE.md §3–4, docs/OPEN_QUESTIONS.md (Q-08, Q-11, Q-17, Q-26) (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`prisma/schema.prisma`, `prisma/migrations/*`, `prisma/seed.ts`, `src/server/db.ts`, `src/server/auth.ts`, `src/server/serializers.ts`, `src/lib/supabase/*`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Get team answers for Q-11 (seeded departments/batches) and Q-17; record.
- [ ] **Step 2:** Write failing tests for `toPublicUser` (only id, name, department, batch; 'Removed user' for banned/deleted).
- [ ] **Step 3:** Write schema + first migration; apply to the dev project.
- [ ] **Step 4:** Write RLS migration; write an integration test using the anon key that tries insert/update/delete on every table (expect denial) and reads Message of a non-member conversation (expect 0 rows).
- [ ] **Step 5:** Create private bucket; test anon cannot read an object.
- [ ] **Step 6:** Write seed (idempotent); demo passwords from env only.
- [ ] **Step 7:** Implement auth helpers; test banned user is rejected.
- [ ] **Step 8:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 9:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] Migrations apply cleanly to an empty database.
- [ ] Anon/authenticated browser clients cannot write any table (AC17).
- [ ] Message rows readable only by participants of their own conversations (AC17); restricting to accepted conversations is a Recommendation (ARCHITECTURE §5).
- [ ] Seed creates demo accounts listed in S02 and structure data; re-running is safe.
- [ ] No passwords or keys in the repo.

## Tests
Serializer unit tests; RLS integration tests; seed idempotency test. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Trip data (T-10); API routes for features.
