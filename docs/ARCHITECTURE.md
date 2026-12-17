# Architecture

> **Approved**: stack and the Hybrid C approach (spec §5, §6). Everything marked **Recommendation** is the handoff author's proposal and must be confirmed against the real repository once it exists (see [`../development/INTEGRATION_GUIDE.md`](../development/INTEGRATION_GUIDE.md)). No code exists yet; nothing here describes implemented functionality.

## 1. Stack (Approved)

| Layer | Choice | Notes |
|---|---|---|
| Web framework | Next.js, TypeScript, Tailwind CSS | App Router (Recommendation). Next.js 16.x is the current major (16.5 per the [Next.js blog](https://nextjs.org/blog/next-16-5), checked 17 Dec 2026), and the blog announced a December 2026 security release ([notice](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026)). Use the latest patched 16.x at bootstrap and record the exact version in DECISIONS.md. |
| Database | Supabase Postgres | Free plan |
| ORM | Prisma | Server-side only |
| Auth | Supabase Auth, email + password | Use `@supabase/ssr` for cookie-based sessions in the App Router ([Supabase server-side auth guide](https://supabase.com/docs/guides/auth/server-side/nextjs)). |
| File storage | Supabase Storage | Private bucket `vouchers`, admin-only read |
| Live messages | Supabase Realtime | Browser subscribes to `Message` inserts for its own conversations only |
| Hosting | Vercel | Free plan |

## 2. Hybrid C (Approved)

```
Browser (Next.js pages, React)
   │  fetch /api/*  (all writes, almost all reads)
   ▼
Next.js API routes (route handlers) ── enforce BR-001…BR-026, serialize public user shape
   │  Prisma (server)            │ Supabase admin client (server, service role)
   ▼                             ▼
Supabase Postgres  ◄──── RLS: deny all browser writes; allow SELECT on Message
   ▲                         only where auth.uid() is a participant
   │ Realtime (Message inserts)
Browser (Supabase JS client, anon key, user JWT)
```

Rules (Approved, spec §6):
1. Login is Supabase Auth email + password. `User.id` = Supabase Auth user id.
2. All writes go through Next.js API routes. Database policies deny direct browser writes to every table.
3. All reads go through API routes, except `Message`: the browser may read message rows only for conversations it belongs to, so Realtime can deliver new messages live.
4. Fee voucher images go in a private Supabase Storage bucket, readable only by the admin.
5. The trip planner runs in an API route; its graph is built from the transport tables and cached.

## 3. Proposed source layout (Recommendation, adapt after inspecting the repo)

```
src/
  app/
    (public)/            landing, login, signup, forgot-password, reset-password, trip, guide
    (app)/               home, batch, walls, posts, messages, discover, profile, more, soon
    admin/               users, reports, guide
    api/                 route handlers (see API_CONTRACTS.md)
    not-found.tsx, error.tsx
  components/
    ui/                  Button, Field, Identity, BatchStamp, PostCard, RouteLeg, MessageBubble, StateBlock, Navigation …
  features/              walls/, messaging/, people/, trip/, admin/, profile/, guide/  (feature logic + hooks)
  server/
    auth.ts              getSessionUser(), requireStudent(), requireAdmin()
    db.ts                Prisma client singleton
    serializers.ts       toPublicUser() and friends (BR-003)
    rules/               pure functions for business rules (unit-tested)
    trip/                graph build, Dijkstra, cache
  lib/
    supabase/            browser + server clients (@supabase/ssr)
    validation.ts        shared zod-style schemas (limits from BR-016)
prisma/
  schema.prisma, migrations/, seed.ts
  (RLS policies live in a Prisma SQL migration; see DATABASE_REQUIREMENTS.md)
```

Validation library: a schema library (e.g. Zod) is a **Recommendation** requiring team approval before install (CLAUDE.md: no new dependency without approval).

## 4. Routes (Recommendation)

| Screen | Route |
|---|---|
| S01 Landing | `/` |
| S02 Login | `/login` |
| S03 Signup | `/signup` (steps as `?step=1..3` or client state) |
| S04 Forgot password | `/forgot-password` |
| S24 Set new password (undesigned) | `/reset-password` |
| S05 Home | `/home` |
| S06 Batch wall | `/batch` |
| S07 Batchmates | `/batch/members` |
| S08 Post detail | `/posts/[id]` |
| S09 New / edit post | `/posts/new?wall=…`, `/posts/[id]/edit` |
| S10 Walls | `/walls` (general), `/walls/department` (own department), `/walls/department/[departmentId]` (admin read-only; others get 403) |
| S11 Messages | `/messages` (Chats), `/messages/requests` |
| S12 Chat | `/messages/[conversationId]`, new request via `/messages/new?to=[userId]` |
| S13 Discover | `/discover` |
| S14 Trip planner | `/trip` |
| S15 Guide index | `/guide` |
| S16 Guide page | `/guide/[slug]` |
| S17 Profile | `/profile` |
| S18 More | `/more` |
| S19 Coming soon | `/soon/[feature]` |
| S20 Admin users | `/admin/users`, `/admin/users/[id]` |
| S21 Admin reports | `/admin/reports` |
| S22 Admin guide | `/admin/guide` |
| S23 Errors | `not-found.tsx`, `error.tsx`, offline banner |
| S25 No access (undesigned) | Shared `<NoAccess/>` state rendered by guarded pages |

Route protection: a Next.js request interceptor (`proxy.ts` in Next.js 16, formerly `middleware.ts`) refreshes the Supabase session and redirects visitors away from student routes. Authorization (role, department, ban) is re-checked in every API route; the interceptor is never the only control.

## 5. Realtime (Approved approach; details Recommendation)

- Browser creates a Supabase client with the anon key and the user's session.
- Subscribes to `postgres_changes` INSERT on table `messages` (model `Message`) filtered by `conversation_id=eq.{id}` (snake_case naming, Q-31).
- RLS `SELECT` policy on `Message`: allowed only if `auth.uid()` is `userAId` or `userBId` of the conversation **and** the conversation is `ACCEPTED` (Recommendation; a pending request's single message is fetched via API).
- Sending is always `POST /api/conversations/{id}/messages` (never a browser insert).
- Target: delivered in under 3 s (AC12).

## 6. Trip planner engine (Approved approach; details Recommendation)

- Nodes: every `Stop` (point stop, bus stop, chingchi point, KU gate, department).
- Edges: consecutive `RouteStop` pairs (ride minutes); `Walk` rows (minutes; only pairs under 500 m); a vehicle-change penalty (value Pending, Q-09).
- Search: Dijkstra from the home node(s) (area centre or nearest stops to the pin) to the department node (or reversed for "KU to home"), producing up to 3 options ranked by total minutes then fewest changes (e.g. k-shortest paths via Yen's algorithm, or Dijkstra with route-exclusion; Recommendation).
- Cache: graph built once per server instance from DB, invalidated on deploy (data is seeded, not edited in Phase 1).
- Map: Leaflet with OpenStreetMap tiles (approved, Q-10 / D-019; free; must follow the OSM tile usage policy and show attribution).

## 7. Security model

See [`../development/CODING_STANDARDS.md#security`](../development/CODING_STANDARDS.md#security) and AC16/AC17. Key points: service-role key only in server env; RLS deny-all; one serializer for public user data; voucher served to admin via short-lived signed URL generated server-side; no home location in any response except to its owner.

## 8. Environments (Recommendation)

| Env | Where | Data |
|---|---|---|
| Local | `next dev` + hosted Supabase dev project (free) | Seed data |
| Preview | Vercel preview per PR | Same dev project |
| Demo | Vercel production | Separate Supabase project if quota allows; otherwise the dev project with fresh seed |

Supabase free projects pause after a week of inactivity: open the dashboard before any demo (spec §5).
