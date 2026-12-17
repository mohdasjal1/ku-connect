# Handoff checklist

Two uses: (A) verifying this package before it goes into the repository, and (B) handing a task from one developer (or session) to another.

## A. Package handoff (completed 2026-12-17; re-run after big changes)

- [x] README explains purpose, status, folder guide, reading order, stack, start steps, Claude Code usage, plugins, limitations.
- [x] CLAUDE.md has session-start protocol, development rules, after-task steps, compaction steps, prompts, conflict rule, reconcile note.
- [x] ROADMAP lists every task with ID, objective, priority, dependencies, screens, docs, deliverables, AC, complexity, suggested owner, parallel flag, status; no dates per task or member names.
- [x] PROGRESS initialised with real state; nothing in frontend/backend/integration marked done.
- [x] docs/ has all 11 required files plus the approved spec.
- [x] Every approved screen has a spec, desktop + phone PNGs for each state, and a prototype source; design index maps them.
- [x] Undesigned screens are listed as such (S24, S25) and not drawn.
- [x] API and database docs mark everything as Proposed; no fabricated endpoints or schemas presented as existing.
- [x] Open questions list every contradiction and gap with a recommended default; nothing silently changed.
- [x] Relative paths only; links checked by script.
- [x] No secrets, credentials or personal data (only fictional sample data; `.env.example` has names only).
- [x] `.gitignore` present.
- [x] Independent review by a separate agent; findings fixed (see CHANGELOG).
- [x] High items in OPEN_QUESTIONS answered (defaults approved 2026-12-17, D-019). Team still reads the Medium and Low items. *(human)*
- [ ] GitHub repository created and package pushed. *(human)*

## B. Task handoff between people or sessions

- [ ] PROGRESS row for the task shows current status and branch.
- [ ] "Session handoff" entry updated: done, unfinished, next step, errors and attempts, pending verification.
- [ ] All work committed on the task branch (pushed only if the human authorised it).
- [ ] Failing tests (if any) named with the failure message.
- [ ] Any mock in use listed with the contract it stands for.
- [ ] Decisions made recorded in DECISIONS.md.
- [ ] New questions added to OPEN_QUESTIONS.md.
