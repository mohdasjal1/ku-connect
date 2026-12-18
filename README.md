# KU Connect — developer handoff package

**"Meet your batch before day one."** KU Connect is a mobile-first web app that helps new University of Karachi students find their batchmates, ask seniors questions on campus walls, message each other through Instagram-style requests, and plan the trip from home to their department by KU point, public bus and chingchi. It is a final-year project (FYP-II) by a four-member team at UBIT, University of Karachi. **It is a student project, not an official University of Karachi service.**

This folder is the complete, self-contained handoff for building Phase 1. It is written so a team member using Claude Code (or working by hand) can start without access to the design conversations. It is ready to become the root of the project's GitHub repository.

## Status

| Done (approved) | Remaining |
|---|---|
| Product spec v1.0 ([`docs/SPEC.md`](docs/SPEC.md)) | All development: repository, frontend, backend, integration, deployment |
| Design system and tokens ([`design/`](design/)) | Trip planner data research (2–3 areas) |
| 23 screens × desktop + phone with every drawn state ([`design/screens/`](design/screens/), [`design/prototypes/`](design/prototypes/)) | Answers to open questions ([`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md)) |
| This handoff package | Two small undesigned screens (S24, S25) built from existing components |

**No code exists yet.** No endpoint, database or deployment exists. Everything about APIs and the database is a **proposal** until implemented. Build window: 18–21 December 2026; internal evaluation: 21 December 2026.

## Folder guide

```
KU-Connect-Handoff/
├── README.md            ← you are here
├── CLAUDE.md            ← rules + session protocol for Claude Code (repo-root ready)
├── ROADMAP.md           ← phases, milestones, tasks, dependencies, parallel lanes
├── PROGRESS.md          ← single source of truth for status + session handoff
├── CHANGELOG.md
├── .gitignore
├── docs/                ← product: spec, requirements, rules, roles, flows, architecture, API, DB, decisions, open questions
├── design/              ← design system, tokens, components, screen specs, navigation, responsive, interaction
│   ├── screens/         ← 166 high-res PNG references (2×), one per state per device, + manifest.json
│   ├── screen-specs/    ← one spec per screen (S01–S25)
│   ├── prototypes/      ← approved Claude Design boards as HTML (reference only) + generator source
│   ├── design-system/   ← original design-system files (tokens.json, README, component CSS + previews)
│   └── assets/          ← icons (SVG), wordmark, font licences
├── development/         ← setup, implementation plan, integration, coding standards, git, testing, DoD, handoff checklist
└── tasks/               ← T-00 … T-20, one file per task
```

## Reading order

1. This README → 2. [`CLAUDE.md`](CLAUDE.md) → 3. [`PROGRESS.md`](PROGRESS.md) → 4. [`ROADMAP.md`](ROADMAP.md) → 5. [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) → 6. [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md) → 7. your task file in [`tasks/`](tasks/) and only the docs it lists.

Designers and reviewers: start at [`design/DESIGN_INDEX.md`](design/DESIGN_INDEX.md).

## Tech stack (approved)

Next.js (TypeScript, Tailwind CSS) · Supabase (Postgres, Auth, Storage, Realtime) · Prisma · Vercel · free plans only. Architecture "Hybrid C": all writes and almost all reads through Next.js API routes; browser reads only its own chat messages directly for Realtime. Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## How to start

1. A team member creates an empty private GitHub repository and copies this folder's contents into it (first commit). This is a human step; AI agents must not publish without authorisation.
2. Follow [`development/SETUP_GUIDE.md`](development/SETUP_GUIDE.md) (Node, Supabase project, environment variables).
3. Start task [`T-00`] (it scaffolds Next.js in a scratch folder and merges it in, because the repository is not empty)(tasks/T-00-bootstrap-repository-and-tooling.md). The trip planner owner can start [`T-10`](tasks/T-10-trip-planner-data-research-and-seed.md) research at the same time.

## Development

Requirements: Node 22 (`.nvmrc`; `>=22.12`) and **npm 11** (`npm install -g npm@11`; npm 10 crashes installing the test tools, see D-201).

```bash
npm ci                          # install exact versions from the lockfile
cp .env.example .env.local      # fill in values (shared privately; never commit)
npm run dev                     # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Generates route types, then `tsc --noEmit` (strict) |
| `npm test` | Vitest unit and component tests (`src/**/*.test.tsx`) |
| `npm run test:e2e` | Playwright against a production server at 390 px and 1280 px; run `npm run build` first, and `npx playwright install chromium` once |
| `npm run build` | Production build |

CI (`.github/workflows/ci.yml`) runs all of these on every pull request.

## Using this package with Claude Code

- Put `CLAUDE.md` at the repository root (it is already there in this folder). Claude Code reads it automatically.
- Open Claude Code in the repo and use the "First session" prompt in [`CLAUDE.md` §6](CLAUDE.md#6-ready-to-use-prompts).
- Each session: the agent reads PROGRESS → ROADMAP → the active task file, inspects git, then continues. Before compaction it writes the session handoff into PROGRESS.
- Several members can work in parallel on different tasks; see [`development/GIT_WORKFLOW.md`](development/GIT_WORKFLOW.md).

### Required plugins / skills

- **Superpowers** (Claude Code plugin): `test-driven-development`, `systematic-debugging`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`. CLAUDE.md refers to these by name.

### Optional tools

- **Caveman** plugin (shorter chat replies; docs and code stay full quality).
- Supabase CLI (local migrations, type generation), Vercel CLI, Playwright browsers, GitHub CLI.
- Design plugin skills (`design:accessibility-review`, `design:design-critique`) for QA.

## Limitations and unresolved decisions

- APIs and the database schema are **proposed**, not confirmed ([`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md), [`docs/DATABASE_REQUIREMENTS.md`](docs/DATABASE_REQUIREMENTS.md)).
- Open questions, contradictions and undesigned states: [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md). High severity items, all **approved with their defaults on 2026-12-17 (D-019)**: report reasons (Q-01), upvote on own content (Q-03), no-access screen (Q-06b), email confirmation off (Q-07), demo sign-in security (Q-08, Q-26), map library (Q-10), seeded data (Q-11).
- Trip data in the prototypes (routes, fares, times) is illustrative until the trip owner's research (T-10).
- No native Claude Design handoff bundle or Figma file exists; prototypes are saved as HTML and PNG. Font binaries are not included (licences only). See [`design/prototypes/README.md`](design/prototypes/README.md).
- Screens exist at two widths (390 px and 1280 px); other widths follow [`design/RESPONSIVE_GUIDELINES.md`](design/RESPONSIVE_GUIDELINES.md).
- All people, emails and messages in designs are fictional.
