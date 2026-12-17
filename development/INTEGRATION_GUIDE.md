# Frontend integration guide

## 1. Inspect before you build

1. Read the repo's current structure (`src/`, `app/`, existing components, API client, hooks). Run `git log` to see who changed what recently.
2. Find existing patterns: data fetching (server components vs client hooks), forms, validation, error handling, test style. **Follow them.**
3. If the repo differs from `docs/ARCHITECTURE.md` (folder names, routes), the repo wins for structure; update the doc and log it in DECISIONS.md.
4. Do not add a competing structure (a second API client, a second component folder, a different state library).
5. No new framework, library or pattern without approval (CLAUDE.md §2).

## 2. Classify each part of a screen

| Category | Meaning | Examples | How to proceed |
|---|---|---|---|
| **Independent UI** | Needs no backend | Landing (S01), More (S18), Coming soon (S19), error pages (S23), layouts, design-system components | Build now (T-01, T-04) |
| **Auth-dependent** | Needs a session but little data | App shell, header avatar, route guards, Profile basics | After T-03 |
| **Backend-dependent** | Needs feature API | Walls (S06, S08–S10), people (S07, S13), messaging (S11, S12), admin (S20–S22), Home (S05) | Build UI against labelled mocks of the **Proposed** contract; switch to real API when its task is DONE |
| **Blocked** | Needs a pending decision or data | Trip real data (T-10), guide fields (Q-15), S24 visuals (Q-06a) | Build what is not blocked; leave a clear TODO with the question ID |
| **Mock-able** | Contract proposed and stable enough | Everything in API_CONTRACTS.md | Mock at the API-client boundary (below) |

## 3. Mocking rules

- Mock at **one boundary**: the typed API client functions (e.g. `features/walls/api.ts` exports `listPosts()`). Components never know whether data is mocked.
- Put mock data in `src/mocks/` (Recommendation), file names and exports containing `MOCK` (e.g. `MOCK_POSTS`). Every mock file starts with a comment: `// MOCK DATA — replace when T-05 is DONE. Contract: docs/API_CONTRACTS.md §2`.
- Use fictional data only (you may reuse prototype names and copy). Never use real student data.
- Toggle via one env flag (e.g. `NEXT_PUBLIC_USE_MOCKS=true`, dev only) or by swapping the client implementation; never ship mocks to the demo build.
- Mock all states: success, empty, error, slow (to show skeletons).

## 4. Replacing mocks with the real API

1. Confirm the API task is DONE and its contract moved to "Confirmed" in API_CONTRACTS.md.
2. Diff the confirmed contract against the mock types. Update types first; let TypeScript show every break.
3. Point the client function to the real endpoint; delete the mock (or keep it only for tests, renamed `fixtures`).
4. Run component tests, e2e for the flow, and compare UI states again.
5. `grep -ri "MOCK" src/` must return nothing outside test fixtures before T-20.

## 5. Data fetching conventions (Recommendation)

- **Approved rule (spec §6):** all reads go through API routes, except Message rows for Realtime. Pages therefore read through `/api/*`.
- **Recommendation, needs team approval:** let server components call the same server functions the API routes use (no HTTP round-trip), with identical auth checks and serializers. This reinterprets Hybrid C, so do not adopt it until it is recorded in DECISIONS.md.
- Client components call `/api/*` via the typed client; mutations then `router.refresh()` or update local state.
- Errors: map API `error.code` to the copy in screen specs; unknown codes → generic error notice with retry.

## 6. Realtime integration (T-09)

- Create the browser Supabase client once (singleton) with the anon key.
- Subscribe on chat mount, unsubscribe on unmount. Dedupe by message id and `clientId` (the sender's optimistic bubble).
- Never insert messages from the browser; always `POST /api/conversations/{id}/messages`.

## 7. Frontend ↔ backend coordination

- The backend owner of a contract changes it **only** by PR that updates API_CONTRACTS.md and notifies UI owners (PR description + mention).
- UI owners raise contract needs as a comment on the API task PR or in OPEN_QUESTIONS, not by inventing endpoints.
- Shared types live in one place (Recommendation: `src/types/api.ts`), imported by both route handlers and clients.
