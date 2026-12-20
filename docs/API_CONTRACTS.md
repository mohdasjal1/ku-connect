# API contracts

## Status: ALL CONTRACTS BELOW ARE **PROPOSED**

- **Confirmed contracts:** the auth routes of §1 implemented in T-03 and the walls routes of §2 implemented in T-05, the account routes of §1 and the saved-home read/remove of §5 implemented in T-14 (see "Confirmed contracts" below). Everything else is still Proposed.
- **Proposed contracts:** everything below. They are a Recommendation derived from the approved spec (features, rules, AC) and the approved screens. The backend owner confirms or changes each one when implementing, then moves it to the "Confirmed" section with a link to the code and its tests.
- The only **approved** facts are architectural: all writes and almost all reads go through Next.js API routes (Hybrid C), auth is Supabase Auth, and the browser reads `Message` rows directly only for Realtime on its own conversations.
- AI agents must **not** invent endpoints beyond this list without recording the addition here (as Proposed) and in [`DECISIONS.md`](DECISIONS.md).

## Confirmed contracts

Template when confirming: `| Method Path | Confirmed in commit/PR | Tests | Notes |`.

| Method Path | Confirmed in commit/PR | Tests | Notes |
|---|---|---|---|
| `POST /api/auth/signup` | T-03, branch `feat/T-03-auth` (PR pending) | `src/features/auth/signup.test.ts` (rollback paths), `tests/api/auth.test.ts` | As proposed. Signs the new student in (session cookie). `fields.voucher` carries the voucher message. Code: `src/app/api/auth/signup/route.ts`, `src/features/auth/signup.ts` |
| `POST /api/auth/login` | T-03 (PR pending) | `tests/api/auth.test.ts`, `src/features/auth/login-rules.test.ts` | Done server-side (sets the cookie). Adds `400 VALIDATION`. Deleted accounts get the same `401` as a wrong password. |
| `POST /api/auth/demo-login` | T-03 (PR pending) | `tests/api/auth.test.ts`, `src/features/auth/demo.test.ts` | `404` also for an unknown or hidden account. Admin account needs `DEMO_LOGIN_ADMIN_ENABLED=true` too (Q-26, D-209). |
| `GET /api/auth/demo-accounts` | T-03 (PR pending) | same | `404` when the flag is off (the login page hides the panel). Accounts not yet seeded are left out. |
| `POST /api/auth/logout` | T-03 (PR pending) | `tests/api/auth.test.ts` | Callable without a session (still `204`). |
| `POST /api/auth/forgot-password` | T-03 (PR pending) | `tests/api/auth.test.ts` (validation only; real email is a manual test, Q-07) | Adds `429 RULE` when Supabase's email limit is hit (says nothing about the account). Link returns via `GET /auth/callback` (D-208). |
| `POST /api/auth/reset-password` | T-03 (PR pending) | `tests/api/auth.test.ts` | Request is `{ password, confirm }` (S24's two fields, checked server-side). `401` message "This link has expired. Request a new one." Signs the user out after success. |
| `GET /auth/callback` | T-03 (PR pending) | manual (reset email) | **Added**: exchanges the reset-email code for a recovery session, redirects to `/reset-password` or `/reset-password?error=expired`. Not under `/api`: it is the URL in the email. |
| `GET /api/me` | T-03 (PR pending) | `tests/api/auth.test.ts`, `src/server/serializers-self.test.ts` | Student **or admin** (the admin's `department`/`batch` are `null`). Code: `toSelfUser` in `src/server/serializers.ts`. |
| `GET /api/structure` | T-03 (PR pending) | `tests/api/auth.test.ts` | As proposed. `intakeYears` = years with a seeded batch, newest first. |
| `GET /api/conversations?tab=` | T-08, branch `feat/T-08-messaging-api` (PR pending) | `tests/api/messaging.test.ts` | Response `{ items: ConversationView[], nextCursor, requestCount }`. `ConversationView = { id, status, iAmRequester, other: PublicUser, lastMessage: Message \| null, updatedAt, acceptedAt }`. Chats = accepted + my waiting requests; Requests = incoming (D-212). `?limit` max 50. |
| `GET /api/conversations/unread-count` | T-08 (PR pending) | same | As proposed. |
| `POST /api/conversations` | T-08 (PR pending) | same, `src/features/messaging/rules.test.ts` | As proposed. Errors: `400 VALIDATION` (also to yourself), `404 NOT_FOUND` (missing, banned, deleted, admin, or someone you blocked), `409 ALREADY_PENDING`, `409 ALREADY_CHAT`, `422 COOLDOWN` ("You can't message this person right now."), `422 DAILY_LIMIT` ("Daily request limit reached"). |
| `GET /api/conversations/{id}` | T-08 (PR pending) | same | `?before=<ISO time>&limit=30`. Response `{ conversation: ConversationView & { blockedByMe, closed }, messages (oldest first), nextBefore }`. Non-participant → `404`. |
| `POST /api/conversations/{id}/messages` | T-08 (PR pending) | same | `201 Message & { clientId }` (`clientId` echoed, not stored). Errors: `422 NOT_ACCEPTED`, `422 CLOSED` (other person banned or deleted), `403 BLOCKED` (you blocked them), `404`. To someone who blocked you: `201`, not stored (D-212). |
| `POST /api/conversations/{id}/accept` | T-08 (PR pending) | same | `{ conversation }`. Requester → `403`; block either way or non-participant → `404`; already declined → `409`; repeat accept is harmless. |
| `POST /api/conversations/{id}/decline` | T-08 (PR pending) | same | `204`. Same errors as accept; repeat decline is harmless. |
| `POST /api/blocks` | T-08 (PR pending) | same | `201`, idempotent. Yourself → `400`; unknown user or admin → `404`. |
| `GET /api/blocks`, `DELETE /api/blocks/{userId}` | T-08 (PR pending) | same | As proposed (`DELETE` idempotent). |
| Realtime on `messages` | T-08 (PR pending) | `tests/api/messaging.test.ts` (participant gets the INSERT in < 3 s, outsider reads nothing) | As proposed. |
| `relation` field (for T-07) | T-08 (PR pending) | `src/features/messaging/rules.test.ts` | Computed by `relationFor()` in `src/features/messaging/rules.ts`; T-07 should reuse it. Someone who blocked you shows as `none`. |
| `GET /api/people` | T-07, branch `feat/T-08-messaging-api` (PR pending) | `tests/api/people.test.ts`, `src/features/people/schemas.test.ts` | Filters `q`, `departmentId`, **`year`** (intake year, instead of `batchId`: the Batch filter offers years, and `/api/structure` has no batch ids, D-215). Response `{ items: Person[], total, nextCursor }` (**added** `total`, for "86 students in Pharmacy"). Never includes the viewer. A to Z. `400` for a bad filter. |
| `GET /api/batch/members` | T-07 (PR pending) | same | Response adds `total`, `nextCursor` and **`batch`** `{ id, label, code, intakeYear, programName, departmentName, departmentShortName, memberCount }` for the S07 header. Includes the viewer (`relation: "self"`). `?q` searches within the batch. |
| `GET /api/people/{id}` | T-07 (PR pending) | same | As proposed; yourself returns `relation: "self"`. |
| `GET /api/trip/areas?q=` | T-11, branch `feat/T-11-trip-engine` (not pushed) | `tests/api/trip.test.ts` (written, not run) | As proposed. `q` matches name or alias, case ignored; empty `q` lists all. |
| `GET /api/trip/destinations` | T-11 (not pushed) | same | As proposed. `hasWalkingData` = the department has a stop with a `Walk` row. |
| `POST /api/trip/plan` | T-11 (not pushed) | same, `src/features/trip/engine.test.ts`, `tests/unit/trip-engine-seed.test.ts` | **Proposed additions:** response `hasWalkingData: boolean` and `notice?: string`: "We don't cover this area yet", "Walking directions coming soon", "Long walk to the first stop (about N min).", or the last two joined with a space; `covered` is also false inside an area when no stop is within 3 km; `fare.minRs`/`fare.maxRs` are `null` when no leg has a price (points only; the note says "point fare to be confirmed"); `Leg.note?` (e.g. "Direction assumed, not verified (Q-37)"). `routeNumber` can name two routes ("Point 6 or Point 9"), or the first two and a count ("Point 1 or Point 2 +6 more", Proposed). `pickupWindow` is per direction ("Pickup 7:15-7:45 AM to KU, Mon-Fri" / "Return from 1:30 PM, Mon-Fri"). Errors: `422 AREA_NOT_RECOGNIZED` (unknown `areaId`), `400 VALIDATION` (also unknown `departmentId`). Rules: D-218. |
| `GET/PUT/DELETE /api/trip/saved` | T-11 (not pushed) | same | Student only (`401` for visitors, `403` banned). `PUT` returns `200` with the same body as `GET`; `label` and `departmentId` optional. Always the session user's row (BR-018). |
| `Person` shape | T-07 (PR pending) | same | `PublicUser & { relation, conversationId }`. **Added** `conversationId` (the viewer's own conversation with that person, or `null`) so "Open chat" / "Reply" link straight to it. |
| `GET /api/admin/users` | T-15, branch `feat/T-15-admin-users` (PR pending) | `tests/api/admin.test.ts`, `src/features/admin/ui/AdminUsers.test.tsx` | As proposed, plus `nextCursor` and `?limit` (max 50). Students only (never the admin, never deleted accounts), newest first. `q` matches name or email. `department` adds `name` (S20 shows the full name). `reportCount` = open reports on their posts and replies. `400` for an unknown status. |
| `GET /api/admin/users/{id}` | T-15 (PR pending) | same | `{ user: row & { reports: { posts, replies }, bannedAt, voucher: { url, mimeType } \| null } }`. `voucher.url` is a signed URL valid 60 s (`null` if signing failed). `bannedAt` = latest BAN ModerationAction. Never home location. Admin, unknown or malformed id → `404`. |
| `POST /api/admin/users/{id}/ban`, `…/unban` | T-15 (PR pending) | same, `tests/e2e/admin.spec.ts` | `{ status: "banned" \| "active" }`. Idempotent: a repeat changes and records nothing. Records `ModerationAction` (`BAN`/`UNBAN`, target `USER`). Admin or unknown user → `404`. |
| Admin `403` code | T-15 (PR pending) | `tests/api/admin.test.ts` | Non-admins get `403 FORBIDDEN` (the existing guard's code), not `NO_ACCESS` as written in §7; no session → `401`. |
| `GET /api/me` (change) | T-15 (PR pending) | `tests/e2e/admin.spec.ts` | A user banned while signed in gets `403 BANNED` and their session cookie is cleared; the app then opens `/login?banned=1` with the S02 suspended message. |
| `GET /api/walls/{scope}/{scopeId?}/posts` | T-05, branch `feat/T-05-walls-api` (PR pending) | `tests/api/walls.test.ts` ("posts"), `src/features/walls/{schemas,cursor,rules,serialize}.test.ts` | Student (own batch / own department / general) or admin (read-all). **`wall` extended** to `{ scope, id, name, memberCount, department: { id, name, shortName } \| null, program: { name } \| null }` for the S06 header. `q` matches title (case-insensitive, `%`/`_` literal) or an exact tag; `tag` exact; tags are stored lower-case without `#`. Paging: `newest` keyset cursor, `top` offset cursor; a cursor from another sort or a bad one → `400 VALIDATION`. Unknown scope, missing/extra/non-UUID id or unknown wall → `404`. Removed posts are left out. Code: `src/app/api/walls/[scope]/posts/route.ts`, `src/app/api/walls/[scope]/[scopeId]/posts/route.ts`, `src/features/walls/posts.ts` |
| `POST /api/posts` | T-05 (PR pending) | same | As proposed; returns `201 Post` (shape below). Admin → `403 FORBIDDEN` (D-219); another student's wall → `403 NO_ACCESS`; unknown wall → `404`. Body required (Q-12). |
| `GET /api/posts/{id}` | T-05 (PR pending) | same | `Post & { replies: Reply[] }`, replies oldest first at both levels (the UI lists the accepted one first). Removed post → `404 NOT_FOUND` "This post was removed."; unknown or malformed id → `404` "Post not found.". Admin reads all. |
| `PATCH /api/posts/{id}` | T-05 (PR pending) | same | Author only. The wall cannot change (Q-06e). `isQuestion: false` on an answered question → `422 HAS_ACCEPTED_ANSWER`. Empty body → `400`. |
| `DELETE /api/posts/{id}` | T-05 (PR pending) | same | `204`. `422 HAS_ACCEPTED_ANSWER` (BR-012). Replies, votes and reports cascade (BR-013); points the post and its replies earned are taken back (D-218). |
| `POST /api/posts/{id}/replies` | T-05 (PR pending) | `tests/api/walls.test.ts` ("replies") | `201 Reply`. Parent must be a live reply of the same post (`404` otherwise); reply to a reply to a reply → `422 MAX_DEPTH`. |
| `PATCH /api/replies/{id}`, `DELETE /api/replies/{id}` | T-05 (PR pending) | same | Author only. Delete removes the replies to it and takes back their upvote points and the accepted bonus; the post becomes unanswered if it was the accepted reply (D-218). |
| `PUT /api/votes` | T-05 (PR pending) | `tests/api/walls.test.ts` ("votes and accept", "races") | As proposed. Also `400` (bad target), `403 FORBIDDEN` (admin) / `NO_ACCESS`, `404` (unknown or removed). +2/−2 points in the same transaction under the post lock; concurrent taps keep points = 2 × votes. |
| `PUT /api/posts/{id}/accepted-reply` | T-05 (PR pending) | same | As proposed. Not the asker or admin → `403 FORBIDDEN`; own reply → `422 OWN_CONTENT` (D-220); reply of another post → `404`. Re-accepting the same reply changes nothing; changing moves the +10. |
| `POST /api/reports` | T-05 (PR pending) | `tests/api/walls.test.ts` ("reports") | Returns `201 { reported: true }`. Once per item ever, also after a dismissal (Q-13) → `409 ALREADY_REPORTED`. Own content → `422 OWN_CONTENT`. Admin → `403 FORBIDDEN`. |
| `GET /api/me` (T-14 fields) | T-14, branch `feat/T-14-profile` (PR pending) | `src/server/serializers-self.test.ts`, `tests/api/profile.test.ts` | **Added** `departmentName`, `program: { id, name } \| null`, `intakeYear: number \| null` (null for the admin). |
| `PATCH /api/me` | T-14 (PR pending) | `tests/api/profile.test.ts`, `src/features/profile/schemas.test.ts` | As proposed: `{ name }` (trimmed, 1–80, signup copy) → `SelfUser`. `400 VALIDATION` with `fields.name`. Student only. |
| `POST /api/me/program-change` | T-14 (PR pending) | same, `src/features/profile/rules.test.ts` | As proposed → `SelfUser`. `400 VALIDATION` when the department/program/intake match no batch or match the current one (change not used); `422 PROGRAM_LOCKED` "You've used your one change. Contact the admin if something is wrong."; two parallel requests: one `200`, one `422`. |
| `DELETE /api/me` | T-14 (PR pending) | `tests/api/profile.test.ts` | As proposed: `{ confirm: true }` (else `400`) → `204`, session cookie cleared. Afterwards login is `401` and the old cookie gets `401`; content shows "Removed user" (D-222). |
| `GET /api/trip/saved`, `DELETE /api/trip/saved` | T-14 (PR pending) | `tests/api/profile.test.ts` | As proposed in §5, owner only (`requireStudent`): `{ home: { lat, lng, label } \| null, departmentId }`; `DELETE` → `204`, idempotent. `PUT` still Proposed (T-11/T-12). |

## Conventions (Proposed)

- Base path `/api`. JSON in and out (`Content-Type: application/json`), except file upload (`multipart/form-data`).
- Auth: Supabase session cookie (via `@supabase/ssr`). Every route resolves the user server-side and rejects banned users with `403 BANNED`.
- Error body: `{ "error": { "code": "STRING_CODE", "message": "Human readable", "fields"?: { "field": "message" } } }`.
- Status codes: `400 VALIDATION`, `401 UNAUTHENTICATED`, `403 FORBIDDEN | BANNED | NO_ACCESS`, `404 NOT_FOUND`, `409 CONFLICT` (duplicate email, already reported, already voted), `422 RULE` (business rule refused, e.g. `DAILY_LIMIT`, `PROGRAM_LOCKED`, `HAS_ACCEPTED_ANSWER`), `429` (rate limit, optional), `500`.
- Pagination: cursor based. Request `?cursor=<opaque>&limit=20` (max 50). Response `{ items: [...], nextCursor: string | null }`.
- Times are ISO 8601 UTC strings. The UI formats them in Asia/Karachi.
- **PublicUser** shape (BR-003), the only user shape any student receives about another student:
  ```ts
  type PublicUser = { id: string; name: string; department: { id: string; shortName: string }; batch: { id: string; label: string } } // label e.g. "BSCS 2027"
  // Removed users (banned or deleted): { id: null, name: "Removed user", department: null, batch: null }
  ```
  Walls add `points: number` next to the author (F6). Nothing else, ever.
  - _Proposed addition (T-02, 2026-12-18):_ the admin account has no department or batch (Q-17), so its PublicUser is `{ id, name: "Admin", department: null, batch: null }`. Implemented in `src/server/serializers.ts` (`toPublicUser`, `publicUserSelect`); consumers must handle `null` department/batch.

## 1. Auth and account

| Method Path | Auth | Purpose | Request | Response | Errors | FR / AC |
|---|---|---|---|---|---|---|
| `POST /api/auth/signup` | Visitor | Create Supabase user + `User` row + voucher upload in one call | multipart: `name, email, password, facultyId, departmentId, programId, intakeYear, voucher(file)` | `201 { user: SelfUser }` + session cookie | `400 VALIDATION` (fields), `409 EMAIL_TAKEN`, `400 VOUCHER_TYPE`, `400 VOUCHER_SIZE` | FR-002/003/004, AC1, AC2 |
| `POST /api/auth/login` | Visitor | Email + password sign-in (or done client-side with Supabase JS; then call `GET /api/me`) | `{ email, password }` | `200 { user: SelfUser }` | `401 INVALID_CREDENTIALS`, `403 BANNED` | FR-005, AC22 |
| `POST /api/auth/demo-login` | Visitor; **only when `DEMO_LOGIN_ENABLED=true`** | One-click demo sign-in | `{ demoAccountId }` | `200 { user }` + session | `404` when disabled | FR-006, AC3 (Q-08 approved, D-019) |
| `GET /api/auth/demo-accounts` | Visitor; same flag | List demo accounts for the login page | — | `{ items: [{ id, name, department, batch, tag: "fresher"|"senior"|"admin" }] }` | — | FR-006 |
| `POST /api/auth/logout` | Student | Sign out | — | `204` | — | F10 |
| `POST /api/auth/forgot-password` | Visitor | Trigger Supabase reset email. Always `202` (no account enumeration) | `{ email }` | `202` | `400 VALIDATION` | FR-007 |
| `POST /api/auth/reset-password` | Recovery session | Set new password | `{ password }` | `204` | `400 VALIDATION`, `401` | FR-007 |
| `GET /api/me` | Student | Current user | — | `SelfUser = PublicUser & { email, role, points, batchChanged, createdAt }` | `401` | — |
| `PATCH /api/me` | Student | Edit name | `{ name }` | `SelfUser` | `400` | FR-034 |
| `POST /api/me/program-change` | Student | One-time department/program/intake change | `{ departmentId, programId, intakeYear }` | `SelfUser` | `422 PROGRAM_LOCKED` | FR-034, BR-002 |
| `DELETE /api/me` | Student | Delete account (content stays as "Removed user") | `{ confirm: true }` | `204` | — | FR-034, BR-023 |
| `GET /api/structure` | Visitor | Faculties, departments, programs, intake years for dropdowns | — | `{ faculties: [{ id, name, departments: [{ id, name, shortName, programs: [{ id, name, code }] }] }], intakeYears: number[] }` | — | FR-002 |

## 2. Walls

`scope` is `batch | department | general`. `scopeId` is the batch or department id (null for general).

| Method Path | Auth | Purpose | Request | Response | Errors | FR / AC |
|---|---|---|---|---|---|---|
| `GET /api/walls/{scope}/{scopeId?}/posts` | Student (scope check); Admin read-all | List posts | `?sort=newest|top&q=&tag=&cursor=&limit=` | `{ wall: { scope, name, memberCount? }, items: PostSummary[], nextCursor }` | `403 NO_ACCESS` | FR-009, FR-019, FR-024, AC4, AC9 |
| `POST /api/posts` | Student (member of wall) | Create post | `{ scope, scopeId, title, body, tags: string[], isQuestion }` | `201 Post` | `400 VALIDATION` (title required ≤150, body ≤2000, ≤3 tags), `403` | FR-020, AC5 |
| `GET /api/posts/{id}` | Student (wall access) | Post with replies (2 levels) | — | `Post & { replies: Reply[] }` | `403`, `404` (removed shows "Post removed" state) | FR-021 |
| `PATCH /api/posts/{id}` | Author | Edit | `{ title?, body?, tags?, isQuestion? }` | `Post` | `403` | FR-020 |
| `DELETE /api/posts/{id}` | Author | Delete (cascades replies) | — | `204` | `422 HAS_ACCEPTED_ANSWER` | BR-012, BR-013 |
| `POST /api/posts/{id}/replies` | Student (wall access) | Reply or reply-to-reply | `{ body, parentReplyId? }` | `201 Reply` | `400`, `422 MAX_DEPTH` | FR-021, AC6 |
| `PATCH /api/replies/{id}` / `DELETE /api/replies/{id}` | Author | Edit / delete reply | `{ body }` | `Reply` / `204` | `403` | FR-020 |
| `PUT /api/votes` | Student | Toggle vote | `{ targetType: "post"|"reply", targetId }` | `{ voted: boolean, count: number }` | `422 OWN_CONTENT` | FR-022, AC7 |
| `PUT /api/posts/{id}/accepted-reply` | Asker on a question | Accept / change accepted reply | `{ replyId }` | `Post` | `403`, `422 NOT_A_QUESTION` | FR-023, AC8 |
| `POST /api/reports` | Student | Report post or reply once | `{ targetType, targetId }` | `201` | `409 ALREADY_REPORTED` | FR-025, BR-014 |

`PostSummary`: `{ id, title, bodyPreview, tags, isQuestion, answered, author: PublicUser & { points }, voteCount, viewerVoted, isOwn, replyCount, createdAt, reportedByViewer }`. `bodyPreview` = first 200 characters (+ "…"). A removed user is `REMOVED_USER` with `points: 0`.
`Post` (_confirmed in T-05_): `PostSummary` without `bodyPreview`, plus `{ body, wall: { scope, id, name }, acceptedReplyId, updatedAt }`.
`Reply`: `{ id, body, author, voteCount, viewerVoted, isOwn, isAccepted, reportedByViewer, parentReplyId, children: Reply[], createdAt }` (_T-05 added `reportedByViewer` for the S08 "Reported" state_). Removed replies are left out together with their replies.
Error codes added in T-05: `422 HAS_ACCEPTED_ANSWER | MAX_DEPTH | OWN_CONTENT | NOT_A_QUESTION`, `409 ALREADY_REPORTED`.

## 3. People and Discover

| Method Path | Auth | Purpose | Request | Response | Errors | FR / AC |
|---|---|---|---|---|---|---|
| `GET /api/batch/members` | Student | Own batch members A–Z, minus blocks both ways | `?cursor&limit` | `{ items: (PublicUser & { relation })[] }` | — | FR-010, AC14 |
| `GET /api/people` | Student | Discover search | `?q=&departmentId=&batchId=&cursor&limit` | `{ items: (PublicUser & { relation })[] }` | — | FR-018, AC14 |
| `GET /api/people/{id}` | Student | One student, for a request composer opened from a name (post author, `/messages/new?to=`) | — | `PublicUser & { relation }` | `404` (also returned when either side blocked the other) | FR-011, FR-015 |

`relation`: `"self" | "none" | "request_sent" | "request_received" | "chat" | "cooldown" ` (cooldown → button disabled with "You can't message this person right now"). Blocked users are never returned.

## 4. Messaging

| Method Path | Auth | Purpose | Request | Response | Errors | FR / AC |
|---|---|---|---|---|---|---|
| `GET /api/conversations?tab=chats|requests` | Student | Inbox | `?cursor` | `{ items: [{ id, other: PublicUser, lastMessage, updatedAt, status }], requestCount }` | — | FR-012 |
| `GET /api/conversations/unread-count` | Student | Badge: pending incoming requests | — | `{ pendingRequests: number }` | — | FR-038 |
| `POST /api/conversations` | Student | Send a request (first message) | `{ toUserId, body }` | `201 { conversation }` (if reverse pending exists: `200` accepted, BR-005); if receiver blocked sender: `201` fake success, nothing delivered (BR-007) | `422 DAILY_LIMIT`, `422 COOLDOWN`, `409 ALREADY_PENDING`, `400` | FR-011/014/016/017, AC10/13/15 |
| `GET /api/conversations/{id}` | Participant | Conversation + messages | `?before=&limit=30` | `{ conversation, messages: Message[] }` | `403`, `404` | FR-013 |
| `POST /api/conversations/{id}/messages` | Participant, accepted only | Send message | `{ body, clientId }` | `201 Message` | `422 NOT_ACCEPTED`, `400` | FR-013, AC12 |
| `POST /api/conversations/{id}/accept` | Receiver | Accept | — | `{ conversation }` | `403` | FR-012 |
| `POST /api/conversations/{id}/decline` | Receiver | Decline (silent to sender) | — | `204` | `403` | FR-014 |
| `POST /api/blocks` | Student | Block | `{ userId }` | `201` | — | FR-015 |
| `GET /api/blocks` / `DELETE /api/blocks/{userId}` | Student | List / unblock | — | `{ items: PublicUser[] }` / `204` | — | FR-034 |

**Realtime (direct, not an API route):** the browser subscribes to INSERT on table `messages` (Prisma model `Message`, mapped per DATABASE_REQUIREMENTS naming) with filter `conversation_id=eq.{id}`. RLS permits SELECT only for participants. Payload columns: `id, conversation_id, sender_id, body, sent_at`.

## 5. Trip planner

| Method Path | Auth | Purpose | Request | Response | Errors | FR / AC |
|---|---|---|---|---|---|---|
| `GET /api/trip/areas?q=` | Visitor | Area name autocomplete from seeded `Area` + aliases | — | `{ items: [{ id, name }] }` | — | FR-026 |
| `GET /api/trip/destinations` | Visitor | Departments with walking data flag | — | `{ items: [{ departmentId, name, hasWalkingData }] }` | — | FR-026 |
| `POST /api/trip/plan` | Visitor | Compute options | `{ from: { areaId } | { lat, lng }, departmentId, direction: "to_ku"|"to_home" }` | `{ covered: boolean, options: TripOption[] (0–3), gateWalk?: Leg }` | `422 AREA_NOT_RECOGNIZED` | FR-027/028/029, AC18–20 |
| `GET /api/trip/saved` | Student | Saved home + trip (owner only) | — | `{ home: { lat, lng, label } | null, departmentId }` | — | FR-031 |
| `PUT /api/trip/saved` / `DELETE /api/trip/saved` | Student | Save / remove | `{ lat, lng, label, departmentId }` | `200` / `204` | `401` (visitor → UI prompts signup) | FR-030/031, AC21 |

T-10 note (2026-12-19): seed data for these endpoints now exists (`prisma/seed/trip/*.json`, seeded: 27 stops, 20 routes, 73 route stops, 1 walk, 3 areas; all minutes estimates). The endpoints stay **Proposed**; T-11 builds and confirms them. No contract changed in T-10. T-11 note (2026-12-20): implemented on `feat/T-11-trip-engine`, pending review and API tests; additions listed under Confirmed contracts.

`TripOption`: `{ rank, label: "Fastest"|…, totalMinutes, fare: { minRs, maxRs, note }, changes, legs: Leg[], path: [lat,lng][] }`. (T-11, Proposed: `minRs`/`maxRs` are `number | null`.)
`Leg`: `{ mode: "walk"|"chingchi"|"bus"|"point", routeNumber?, from, to, minutes, fare?, pickupWindow?, source, lastChecked: "YYYY-MM", stale: boolean }` (stale = lastChecked ≤ 2024-12, BR-017). T-12, Proposed (D-226): `Leg.path: [lat,lng][]`, the map line for that leg from its start to its end (every stop a ride passes); `gateWalk` has one too. The S14 screen draws rides solid and walks dashed from it.

## 6. First things first

| Method Path | Auth | Purpose | Response |
|---|---|---|---|
| `GET /api/guide` | Visitor | Index ordered by `order` | `{ items: [{ slug, title, section, summary }] }` |
| `GET /api/guide/{slug}` | Visitor | Page | `{ slug, title, section, body, lastChecked?, updatedAt }` |
| `POST /api/admin/guide`, `PATCH /api/admin/guide/{id}`, `DELETE /api/admin/guide/{id}` | Admin | Create / edit / delete | `GuidePage` / `204` |

`section`, `summary`, `lastChecked` appear in the approved admin design (S22) but not in the spec data model (Pending Q-15).

## 7. Admin

| Method Path | Auth | Purpose | Request | Response | FR / AC |
|---|---|---|---|---|---|
| `GET /api/admin/users` | Admin | Search users | `?q=&status=active|banned|reported&cursor` | `{ items: [{ id, name, email, department, batch, createdAt, status, reportCount }], total }` | FR-035 |
| `GET /api/admin/users/{id}` | Admin | Detail + voucher signed URL (expires in 60 s) | — | `{ …, voucherUrl }` | FR-035, FR-004 |
| `POST /api/admin/users/{id}/ban` / `…/unban` | Admin | Ban / unban (records ModerationAction) | — | `{ status }` | FR-035, AC22 |
| `GET /api/admin/reports?status=open|resolved` | Admin | Queue grouped by target with count. **Confirmed T-16 (D-225)**, default `open`, bad status 400 | — | `{ items: [{ targetType, targetId, postId, wall: { scope, id, name }, excerpt, author: { id, name, department, batch, status }, count, createdAt, lastReportedAt, status: open|removed|dismissed }], openCount }` | FR-036 |
| `POST /api/admin/reports/{targetType}/{targetId}/remove` | Admin | Remove content (soft delete; disappears for everyone). **Confirmed T-16**: idempotent; unknown type or id 404; points taken back, reports → REMOVED (D-225) | — | `204` | AC23 |
| `POST /api/admin/reports/{targetType}/{targetId}/dismiss` | Admin | Dismiss. **Confirmed T-16**: open reports → DISMISSED; idempotent; unknown 404 | — | `204` | FR-036 |

Admin routes return `403 NO_ACCESS` for non-admins (AC24).
