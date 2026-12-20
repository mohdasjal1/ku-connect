# T-05 Walls API: design

Status: approved by the user on 2026-12-19 ("do what's best" on the calls below). Task file: [`tasks/T-05-walls-api-posts-replies-votes-accept-points.md`](../../../tasks/T-05-walls-api-posts-replies-votes-accept-points.md).

## Intent

A server-side API for the three walls (batch, department, general). It must make AC4–AC9 and BR-009…BR-014, BR-016, BR-019…BR-022 pass at API level, so that T-06 (walls UI) and T-16 (admin reports) can build on it. There is no UI in this task.

## Goals, non-goals, anti-goals

- **Goals:** the routes of `docs/API_CONTRACTS.md` §2, with every rule enforced on the server, authors only as PublicUser (+ points), and points that stay correct through votes, unvotes, accepting a reply, changing the accepted reply and deletes.
- **Non-goals:** UI (T-06), admin removal and the reports queue (T-16), admin edit or delete of content, notifications.
- **Anti-goals:** leaking email, voucher or home (BR-003), a student reading another department's wall (AC4), points drifting from what the walls show, a `500` for bad input.

## Constraints

- Hybrid C: all reads and writes go through Next.js API routes with Prisma. Browser roles have no table access (D-205).
- No schema change: `Post`, `Reply`, `Vote` and `Report` exist with their unique constraints and CHECKs (T-02).
- Reuse: `requireStudent`/`requireUser`, `ApiError`/`errorResponse`, `apiRoute`/`readJson`, `publicUserSelect`/`toPublicUser`, and `fieldErrors` from `src/features/auth/schemas.ts`.
- Next.js 16 route handlers: `params` is a Promise (`node_modules/next/dist/docs/app/api-reference/file-conventions/route.md`).

## Approaches

1. **Points as a counter on `User.points`, changed in the same transaction as each write (chosen).** Reads stay cheap (wall lists show points next to every author), and the column already exists. The cost is that every write path must adjust points correctly, deletes included.
2. **Points computed on read** (2 × votes received + 10 × accepted). Never drifts, but every list needs an aggregate per author, and `User.points` would go unused.
3. **Points kept when content is deleted** (counter, no adjustment on delete). Simpler, but points stop matching what the walls show.

## Decisions (Claude's calls, approved by the user)

- **D-218 Points:** +2 per upvote received, removed on unvote. +10 to the accepted reply's author, moved when the accepted reply changes. **Deleting a post or reply takes back the points it earned** (its votes, and the +10 if it was the accepted reply). All of this runs inside one transaction.
- **D-219 Admin on walls is read-only**, General wall included. `API_CONTRACTS` says "Student" for writes. The permissions matrix says the admin can post on General, which conflicts; this is logged as **Q-37**.
- **D-220 No accepting your own reply** (`422 OWN_CONTENT`), the same reasoning as no voting on your own content. Students cannot report their own content either (`422 OWN_CONTENT`).
- **Q-12 / Q-13 defaults applied:** post body required. A report is once per item, ever (the unique constraint already enforces this).
- **Removed content** (`removedAt` set by the admin in T-16): left out of lists and reply counts. `GET /api/posts/{id}` returns `404 NOT_FOUND` "This post was removed." Votes, replies, reports and edits on removed content return `404`.
- **Removed users** (banned or deleted authors) appear as `REMOVED_USER` with `points: 0`.
- **Tags:** trimmed, leading `#` removed, lowercased, de-duplicated, 1–30 characters each, at most 3 (BR-022).
- **Search:** `q` (trimmed, ≤ 100 characters) matches the title case-insensitively, or a tag equal to the normalised `q`. `tag` filters by an exact normalised tag.
- **Paging:** opaque base64url cursor. `newest` uses keyset `(createdAt desc, id desc)`. `top` uses an offset with order `(votes desc, createdAt desc, id desc)`. `limit` defaults to 20, maximum 50.
- **Contract additions (recorded in API_CONTRACTS):**
  - `wall` in list responses: `{ scope, id, name, memberCount, department, program }`, so S06 can draw "UBIT · BSCS 2027 / Computer Science · BS Computer Science · 43 members".
  - `Post` shape defined (below).
  - `Reply.reportedByViewer` (S08 "Reported" state on replies).
  - Error codes `HAS_ACCEPTED_ANSWER`, `MAX_DEPTH`, `OWN_CONTENT`, `NOT_A_QUESTION` (422) and `ALREADY_REPORTED` (409).
- **Post shape:** `{ id, wall: { scope, id, name }, title, body, tags, isQuestion, answered, acceptedReplyId, author: PublicUser & { points }, voteCount, viewerVoted, isOwn, reportedByViewer, replyCount, createdAt, updatedAt }`. `GET` adds `replies: Reply[]` (top level oldest first, each with `children` oldest first; the client puts the accepted reply first).
- **Accepting a nested reply** is allowed (the spec does not restrict which reply). Where it is displayed is T-06's concern.
- **Malformed ids** (not a UUID) return `404`, never `500`.

## Left to the builder

File split inside `src/features/walls/`, query shapes, and the test fixture mechanics. Follow the T-03 patterns.
