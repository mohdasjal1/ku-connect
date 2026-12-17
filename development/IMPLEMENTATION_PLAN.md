# KU Connect Phase 1 implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task by task. Each task's steps are in [`../tasks/`](../tasks/) with checkbox (`- [ ]`) syntax.

**Goal:** Build and deploy the Phase 1 KU Connect web app (batchmates, walls, message requests, trip planner, admin) for the internal evaluation on 21 December 2026.

**Architecture:** Next.js App Router app on Vercel. Hybrid C: API route handlers enforce every business rule and talk to Supabase Postgres through Prisma; Supabase Auth issues sessions (cookies via `@supabase/ssr`); the browser subscribes to Supabase Realtime for its own chat messages only; vouchers in a private Storage bucket; trip planner as a cached graph + Dijkstra in an API route.

**Tech stack:** Next.js 16.x (latest patched), TypeScript strict, Tailwind CSS, Supabase (Postgres, Auth, Storage, Realtime), Prisma, Vercel. Test tooling pending approval (Q-16; recommended Vitest, Testing Library, Playwright, axe).

**Spec:** [`../docs/SPEC.md`](../docs/SPEC.md) (approved v1.0). Executors read the spec and this plan together.

## Global constraints

- Build window 18–21 December 2026; evaluation 21 December 2026. Free plans only.
- Other students see only name, department, batch (BR-003). No email, voucher or home location in any student-facing response (AC16).
- Browser cannot write any table; can read `Message` rows only for its own conversations (AC17).
- Text limits: posts 2,000; replies and messages 1,000; titles 150 (BR-016). Title required.
- Voucher: JPG, PNG or PDF, ≤ 5 MB. Password ≥ 8 characters.
- 20 new requests per day; 7-day cooldown after decline; two reply levels; +10 accepted reply, +2 per upvote.
- Every transport leg shows source + last checked; data from 2024 or earlier shows "may have changed".
- Usable at 360 px and desktop; sidebar from 960 px. Design tokens only; Lucide-style icons; light mode only.
- Copy: sentence case, verbs on buttons, no exclamation marks, no emoji in UI.
- Never present as official University of Karachi (no crest, logo, colours).
- No new dependency, framework or pattern without approval; no secrets in the repo.

## Review focus

Inputs and failure modes the spec implies but feature tests might miss. Each has a test in the owning task.

1. **Data leakage through nested objects** — a post's author, a reply's author, a request's sender or Discover results accidentally include `email` or other fields because a Prisma `include` returns the full `User`. Expectation: only PublicUser. Test: T-18 response scanner + `toPublicUser` tests in T-02.
2. **Race conditions on toggles and limits** — double-tapping upvote, two simultaneous requests at the 20/day limit, both users requesting each other at the same moment. Expectation: one vote, limit holds, one conversation. Test: unique constraints + concurrent API tests in T-05 and T-08.
3. **Blocked / banned / deleted users in every list** — a banned author's post, a deleted user's chat, a blocker in Discover. Expectation: "Removed user", read-only chat, never listed. Tests in T-05, T-07, T-08, T-14.
4. **Points drift** — unvote, accepted reply changed, post deleted, content removed by admin. Expectation: points always equal +10 × accepted + 2 × current upvotes on live content (Recommendation: recompute on change rather than increment blindly, or test invariants). Test: invariant test in T-05.
5. **Small screens and long text** — 360 px width with long names ("Muhammad Ali Shah", long department names), 150-character titles, 1,000-character messages, Urdu or emoji input. Expectation: wraps or truncates without horizontal scroll; Unicode stored and shown correctly. Tests in T-19 and T-06/T-09 component tests.

## File structure (proposed; confirm in T-00)

See [`../docs/ARCHITECTURE.md` §3](../docs/ARCHITECTURE.md#3-proposed-source-layout-recommendation-adapt-after-inspecting-the-repo). Responsibilities: `src/server/rules/*` pure business-rule functions (unit-tested, no I/O); `src/app/api/*` thin route handlers (auth → validate → rules → Prisma → serialize); `src/features/*` UI per feature; `src/components/ui/*` design-system components; `src/server/serializers.ts` the only place user objects are shaped for output.

## Interfaces shared across tasks

| Produced by | Interface | Consumed by |
|---|---|---|
| T-01 | `Button`, `Field`, `Identity`, `BatchStamp`, `PostCard`, `RouteLeg`, `MessageBubble`, `StateBlock`, `Dialog`, `Toast`, `SegmentedSwitch`, `Tabs`, nav shells | All UI tasks |
| T-02 | `getSessionUser(): Promise<SessionUser \| null>`, `requireStudent(): Promise<SessionUser>`, `requireAdmin(): Promise<SessionUser>`, `toPublicUser(u): PublicUser`, Prisma client `db` | All API tasks |
| T-02 | `PublicUser`, `SessionUser` types (shape in API_CONTRACTS) | All |
| T-03 | Session cookie + `proxy.ts` redirects | All pages |
| T-04 | Layouts `(public)`, `(app)`, `admin`; `NoAccess`; `useUnreadRequests()` hook (mock until T-08) | T-06, T-09, T-13, T-15 |
| T-05 | Walls endpoints (API_CONTRACTS §2) | T-06, T-13, T-16 |
| T-08 | Messaging endpoints (§4); `relation` field semantics | T-07, T-09, T-13, T-14 |
| T-11 | `planTrip(input): TripPlan`, trip endpoints (§5) | T-12, T-13, T-14 |

## Task list and order

See [`../ROADMAP.md`](../ROADMAP.md) for the full table, dependency graph, milestones and parallel lanes. Summary:

Order of work by lane (no dates; dependencies in ROADMAP.md decide what can start):

| Lane | Order |
|---|---|
| A (frontend) | T-00 → T-01 → T-04 → T-06 (mocks, then real API) → T-13 → T-19 |
| B (backend) | T-02 → T-03 → T-05 → T-08 → T-18 |
| C (trip) | T-10 research from the start → T-10 seeding (after T-02) → T-11 → T-12 |
| D (people/admin) | T-07 (mocks) → T-09 → T-15 → T-16 → T-14 → T-20 → T-17 if time |

## Self-review (done when the plan was written)

- **Spec coverage:** every F1–F12 maps to tasks (traceability in `design/SCREEN_INVENTORY.md`). AC1–AC26 each appear in at least one task's acceptance list.
- **Gaps found and added:** S24 set-new-password (T-03), S25 no-access (T-04), security verification (T-18), visual/a11y QA (T-19), demo readiness (T-20).
- **Open decisions** that change implementation are listed in `docs/OPEN_QUESTIONS.md` and referenced from the tasks they affect.

## Execution handoff

Team chooses per task: **subagent-driven** (fresh agent per task, reviewer between tasks; best for the API tasks with many rules) or **native** (one agent works through the task file; fine for UI tasks). Before starting, a human reviews this plan and the open questions.
