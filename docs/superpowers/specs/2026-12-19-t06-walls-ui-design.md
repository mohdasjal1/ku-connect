# T-06 Walls UI: design

Date: 2026-12-19. Task: [`tasks/T-06-walls-ui-batch-wall-walls-post-detail-new.md`](../../../tasks/T-06-walls-ui-batch-wall-walls-post-detail-new.md). API: T-05 (merged, PR #7), contracts in `docs/API_CONTRACTS.md` §2 (confirmed).
The user asked the agent to settle open questions itself ("do what's best"); every call below is the agent's and is recorded in DECISIONS D-221.

## Intent

Students use the walls to ask and answer: the batch wall (S06), the General and department walls (S10), a post with its replies (S08), and the new/edit form (S09). The screens must match the approved references (390 and 1280 px, every drawn state) and pass AC4–AC9 end to end against the real API.

## Goals

- S06 `/batch`: batch header (existing `BatchHeader`) + "New post", sort Newest / Most upvoted, search, feed, empty "Day zero" state, loading skeleton, error notice with retry, end line "You've reached the first post on this wall.", phone FAB "New post".
- S10 `/walls` (General) and `/walls/department/[id]`: title "Walls" + scope line, tabs General | {department}, same feed tools, "No posts match "{q}"" state, another department's id → S25 ("This wall is only for students of that department.").
- S08 `/posts/[id]`: back link "{wall} wall", post card with labels, ⋯ menu (own: Edit post, Delete [disabled "Has accepted answer"]; others: Report), replies "N replies" with Top/Newest, accepted reply first with band, one nested level, Reply / Accept answer / Change accepted, reply composer 0 / 1,000, points footnote, toast "Reported. The admin will take a look.", removed state "This post was removed", no-access state.
- S09 `/posts/new?wall=batch|department|general` and `/posts/[id]/edit`: "Post on" radio cards, title with counter /150 ("Add a title. Every post needs one."), details /2,000 (required, Q-12), tags up to 3 chips + "Add a tag", question toggle on highlight-soft, primary "Post to {wall}" → "Posting…"; edit variant (Q-06e) "Edit post", wall locked, "Save changes".
- Votes optimistic: toggle at once, roll back with a toast on error. Own content shows the count only (BR-010, Q-03).
- Admin (D-219, Q-06d): reads walls; New post, vote, reply, accept and report are hidden.

## Non-goals

Home previews (T-13); admin reports queue (T-16); admin department picker (Q-06d, deferred); author name opening a message request (S08 Recommendation, deferred: needs the people relation lookup, not required by any AC); live updates (walls refresh on load, AC5).

## Anti-goals

Never show another student's private fields (only PublicUser + points from the API). No new dependencies. No copying the prototype HTML. No hard-coded colours or sizes: tokens and `kc-` classes only.

## Constraints

Next.js 16 (params are Promises; runtime data read inside Suspense, like `/messages/[id]`). Hybrid C: browser calls `/api/*` through `src/lib/api-client.ts`. Server stays the authority; UI checks are convenience. Tests: Vitest + RTL, Playwright + axe.

## Approaches

1. **Client components per screen fetching the API (chosen).** Same as S07, S11–S13, S20 already in the repo; pages stay static shells, the session comes from `useSession`. Consistent, testable with a mocked `api`.
2. Server components reading Prisma directly. Faster first paint, but breaks Hybrid C (writes still via API), duplicates access checks and differs from every other screen. Rejected.
3. A data library (SWR/React Query) for caching and optimistic updates. Needs a new dependency and approval; the app's small `api()` helper plus local state is enough. Rejected.

## Shape

- `src/features/walls/types.ts`: browser-safe response types (moved from `serialize.ts`, which re-exports them).
- `src/features/walls/ui/`: `format.ts` (author line, wall labels, reply sorting, highlight split, new-post URL), `PostCard`, `VoteButton` + `useVote`, `WallFeed` (sort, search, list, pagination, states), `BatchWall`, `WallsPage`, `PostDetail` + `ReplyThread`, `PostForm`, `SegmentedSwitch`, `Menu`, `TagInput`.
- Icons added: plus, reply, flag, edit, dots-vertical.
- CSS in `src/styles/components.css` under a "Walls (T-06)" block, tokens only.
- Nav: `/posts/new` → "Walls / New post", `/posts/*` → "Walls" breadcrumb.

## Left to the builder

Exact markup and class names; skeleton shapes; debounce timing (300 ms like S07); page size (20).
