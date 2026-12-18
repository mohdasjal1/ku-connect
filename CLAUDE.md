# CLAUDE.md — KU Connect

Instructions for Claude Code (and any AI coding agent) working in this repository. Humans: read [`README.md`](README.md) first.

KU Connect is a mobile-first web app for new University of Karachi students: batchmates, walls (Q&A), message requests and a door-to-department trip planner. Stack (approved): Next.js + TypeScript + Tailwind, Supabase (Postgres, Auth, Storage, Realtime), Prisma, Vercel, free plans only. Architecture (approved): **Hybrid C** — all writes and almost all reads go through Next.js API routes; the browser reads only its own `Message` rows directly for Realtime.

> If this repository already had a `CLAUDE.md` before this file was added, **do not overwrite it**. Merge: keep the existing project-specific rules, add the sections below that are missing, and note conflicts in `docs/OPEN_QUESTIONS.md`.

## 1. Session start protocol (every session)

1. Read this file.
2. Read [`PROGRESS.md`](PROGRESS.md) (current state, active task, blockers, last session handoff).
3. Read [`ROADMAP.md`](ROADMAP.md) (where the active task sits, dependencies).
4. Identify the active task (from PROGRESS "Current task" or the user's request). Open its file in [`tasks/`](tasks/).
5. Read **only** the docs that task lists, plus [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md) entries it touches. Do not read the whole package every time.
6. Inspect the repository: `git status`, `git log --oneline -15`, current branch, the files the task will touch, existing components and helpers.
7. Compare what PROGRESS says with what the code shows. If they differ, trust the code and tests for current state, and fix PROGRESS.
8. Note blockers. Then continue from the recorded next step. **Do not redo completed work.**

## 2. Rules during development

**Process (Superpowers skills, use when available):**
- New behaviour → `superpowers:test-driven-development` (failing test first).
- Any bug or failing test → `superpowers:systematic-debugging` before changing code.
- Multi-step task → follow the task file with `superpowers:executing-plans`; if the plan is missing, use `superpowers:writing-plans` first.
- Before claiming anything works → `superpowers:verification-before-completion` (run the commands, read the output).
- Before a PR → `superpowers:requesting-code-review`; when receiving review → `superpowers:receiving-code-review`.

**Product and design:**
- Follow the approved requirements ([`docs/SPEC.md`](docs/SPEC.md), [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md), [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md)) and the approved design ([`design/`](design/)). Match the screen references in `design/screens/`.
- Use design tokens and existing components. No hard-coded colours, spacing or fonts. Reuse before creating; register any new component in `design/COMPONENT_LIBRARY.md`.
- Privacy rule everywhere: other students see only **name, department, batch**. Never return another student's email, voucher or home location from any API.
- Prototype HTML in `design/prototypes/` is **reference only**. Do not copy it into the app.

**Engineering:**
- Respect the existing architecture and folder structure. Do not introduce a new framework, library or pattern without the user's approval; ask first and record the decision in `docs/DECISIONS.md`.
- Do not rebuild working functionality. Do not modify unrelated features. Keep diffs focused on the active task.
- **Do not invent backend endpoints or data contracts.** Use `docs/API_CONTRACTS.md`. If something is missing, propose it there (marked Proposed) and tell the user.
- Enforce every business rule server-side in API routes. UI checks are convenience only.
- **Never hardcode secrets or credentials.** Use environment variables; keep `.env*` out of git (only `.env.example` with names). The Supabase service-role key and database URL are server-only.
- Mock data must be clearly labelled (`MOCK` in names/comments, kept in `src/mocks/` or similar) and removed or replaced when the real API exists (see `development/INTEGRATION_GUIDE.md`).
- Verify assumptions against the codebase (grep, read) before relying on them.
- **Next.js 16 differs from older versions** (e.g. `proxy.ts` replaces `middleware.ts`). Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/`. [`AGENTS.md`](AGENTS.md) holds the same note; `next dev` regenerates it, so leave it in place.
- Keep accessibility (WCAG 2.1 AA target), security and performance in every change.
- Do not change scope. Anything outside the active task's scope needs the user's authorisation.
- Ask the user only for **material** decisions (scope, new dependencies, data model changes, conflicts with approved docs). Decide small things yourself and state them.
- Being concise in chat is fine; never cut corners on code, tests or docs because of it.

**Git (see [`development/GIT_WORKFLOW.md`](development/GIT_WORKFLOW.md)):**
- Work on a task branch (`feat/T-05-walls-api`). Commit small, meaningful commits.
- **Never push, merge, force-push, rebase shared branches, delete branches, or run other destructive Git commands without explicit authorisation from the user in this session.**

## 3. When docs and code disagree

- Approved requirements and design define **intended** behaviour.
- The repository and its tests define **current** behaviour.
- If they conflict in a way that matters (behaviour, data, security, UX), **do not silently pick one**. Stop, describe the conflict, propose a resolution, and log it in `docs/OPEN_QUESTIONS.md`. Minor doc staleness (a path moved) may be fixed directly with a note in CHANGELOG.
- Spec > approved screens > design-system README > handoff recommendations, unless a later entry in `docs/DECISIONS.md` says otherwise.

## 4. After each task

1. Run: lint, typecheck, unit/component tests, e2e for the touched flows, build. All must pass. Paste a summary.
2. Compare the UI with the design references (desktop and phone, every state) and the task's acceptance criteria. Attach screenshots or describe differences.
3. Update [`PROGRESS.md`](PROGRESS.md): set the task to `IN REVIEW` with verification evidence, blockers and known issues. The status becomes `DONE` only after review and merge to `main` by an authorised human (whoever merges, or the agent in a later session when told the PR was merged).
4. Update [`ROADMAP.md`](ROADMAP.md) status column.
5. Record decisions in `docs/DECISIONS.md`; confirmed API contracts in `docs/API_CONTRACTS.md`; notable changes in [`CHANGELOG.md`](CHANGELOG.md).
6. Name the next task and its first step in PROGRESS "Session handoff".

Statuses: `NOT STARTED`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE`. A visually complete screen is **not** DONE. See [`development/DEFINITION_OF_DONE.md`](development/DEFINITION_OF_DONE.md).

## 5. Before context compaction or ending a session

Write to PROGRESS.md "Session handoff", in **your own sub-entry** (`### T-XX (name)`; overwrite only your entry, never another developer's):
- What was done this session (files changed, commits).
- Unfinished work and exact next step.
- Errors seen and approaches tried (what failed and why).
- What still needs verification.
- Open questions raised.
Commit the PROGRESS update on the task branch (do not push unless authorised).

## 6. Ready-to-use prompts

**First session (new team member):**
> Read CLAUDE.md, README.md, PROGRESS.md and ROADMAP.md. Inspect the repository (git status, recent commits, structure). Summarise the project state, the next unblocked task for me, its dependencies and any open questions that block it. Do not write code yet.

**Resume:**
> Follow the CLAUDE.md session start protocol. Tell me the active task, what was done last session, the next step, and blockers. Then continue the task from that step using TDD.

**Prepare for compaction / end of session:**
> Follow CLAUDE.md section 5. Update the PROGRESS.md session handoff with done work, unfinished work, errors and attempts, pending verification and the exact next step. Commit it on the current branch. Do not push.

**Complete a task:**
> Run the full verification for task T-XX (lint, typecheck, tests, e2e for touched flows, build). Compare with the design references and each acceptance criterion and show evidence. If everything passes, set the task to IN REVIEW in PROGRESS.md and ROADMAP.md, update DECISIONS.md, API_CONTRACTS.md and CHANGELOG.md, and prepare a PR description. Do not push or merge unless I authorise it.

**Review another developer's work:**
> Review branch <branch> for task T-XX using superpowers:requesting-code-review conventions. Check: acceptance criteria with evidence, business rules enforced server-side, privacy rule (no email/voucher/home in responses), design match against design/screens, tests present and meaningful, no secrets, no unrelated changes, docs updated. Report findings by severity with file:line. Do not change code unless I ask.

## 7. Key paths

| What | Where |
|---|---|
| Approved spec | `docs/SPEC.md` |
| Requirements, rules, roles, flows | `docs/` |
| API (all Proposed until confirmed) | `docs/API_CONTRACTS.md` |
| Data model (Proposed) | `docs/DATABASE_REQUIREMENTS.md` |
| Open questions | `docs/OPEN_QUESTIONS.md` |
| Design system and tokens | `design/DESIGN_SYSTEM.md`, `design/DESIGN_TOKENS.json` |
| Screen specs and images | `design/screen-specs/`, `design/screens/`, `design/DESIGN_INDEX.md` |
| Dev guides | `development/` |
| Tasks | `tasks/` |
