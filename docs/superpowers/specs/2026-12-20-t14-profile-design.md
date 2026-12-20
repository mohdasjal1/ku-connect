# T-14 Profile and settings: design

Date: 2026-12-20. Task: [`tasks/T-14-profile-and-settings.md`](../../../tasks/T-14-profile-and-settings.md). Screen: S17 ([`design/screen-specs/S17-profile.md`](../../../design/screen-specs/S17-profile.md)). Dependencies T-03 (auth) and T-08 (blocks) are merged; T-11 (saved home / trip engine) is not started.
The user asked the agent to settle open questions itself ("do what's best") and not to wait for approval; every call below is the agent's and is recorded in DECISIONS D-222.

## Intent

A student manages their own account on one page: name, the one-time program change (BR-002), points, saved home, blocked people, log out and account deletion (BR-023). It replaces the T-04 `/profile` placeholder (which only had Log out).

## Goals

- API: `PATCH /api/me` (name), `POST /api/me/program-change` (once, `422 PROGRAM_LOCKED` after), `DELETE /api/me` (content stays as "Removed user"), `GET /api/trip/saved` and `DELETE /api/trip/saved` (owner only).
- S17 `/profile`, desktop and phone, states: Default, Editing name (+ "Name saved" toast), Change program (picker, then confirm dialog), Program locked ("You've used your one change. Contact the admin if something is wrong." + "Already changed"), Delete account (type DELETE to confirm). Every list has loading, empty, error + retry.
- Server enforces everything; the UI checks are convenience.

## Non-goals

Email change and photo upload (task: never). Saving or editing the home location itself (`PUT /api/trip/saved` belongs to T-11/T-12 with the area picker and map). Password "last changed" date (no data source).

## Anti-goals

No other student's private data in any response (blocked list stays PublicUser). No new dependency. No hard-coded colours or sizes. A deleted account must never be able to sign in or call the API again.

## Approaches

1. **Account routes under `/api/me` + a small `src/features/profile/` (chosen).** Matches API_CONTRACTS §1 and the feature-folder layout used by walls, messaging, people, admin. Pure rules (`decideProgramChange`) unit-tested, Prisma service, live HTTP tests.
2. One `PATCH /api/me` taking name or program. Fewer routes, but mixes a free edit with a one-time locked action and breaks the proposed contract. Rejected.
3. Hard-delete the user row on account deletion. Breaks BR-023 (posts and replies must stay as "Removed user") and the foreign keys. Rejected; soft delete with `deletedAt` (already honoured by login, `requireUser`, people, messaging, walls).

## Decisions (agent's calls)

1. **Program change** `POST /api/me/program-change { departmentId, programId, intakeYear }`. The trio must match a seeded batch (program belongs to department) → else `400 VALIDATION`. Same as the current batch → `400 VALIDATION` "That's already your program.". Already changed → `422 PROGRAM_LOCKED`. The lock is taken atomically (`UPDATE … WHERE batch_changed = false`), so two parallel requests cannot both change. Posts keep their `scopeId`, so old posts stay on the old walls (BR-002). Returns `SelfUser`.
2. **Name** `PATCH /api/me { name }`: trimmed, 1–80 characters (signup's rule and copy). Returns `SelfUser`.
3. **SelfUser gains** `departmentName`, `program { id, name } | null` and `intakeYear` (additive), so S17 shows "Computer Science (UBIT)" and "BS Computer Science · 2027" without parsing the batch label.
4. **Delete account** `DELETE /api/me { confirm: true }` → `204`. One transaction: set `deletedAt`, replace name with "Removed user" and email with `deleted-{id}@deleted.invalid` (frees the address, removes personal data), delete the saved home, blocks both ways and the voucher row; then remove the voucher file, sign the session out and delete the Supabase Auth user. If the Auth delete fails the account still cannot be used (`deletedAt` is checked on login and on every request); the error is logged. Posts, replies, votes and messages stay: the spec ("Same as banned: content stays as 'Removed user'; conversations closed") and Q-14's default (the other person can still read the chat, composer disabled) win over the S17 dialog line "Your messages … are deleted". Dialog copy becomes: "You'll be logged out and can't log back in. Your saved home is deleted and your chats are closed." Logged as Q-38.
5. **Saved home**: `GET /api/trip/saved` → `{ home: { lat, lng, label } | null, departmentId }`, `DELETE /api/trip/saved` → `204` (idempotent), owner only, as proposed in §5. "Edit" links to `/trip` (the planner saves the home, T-12). No home → "No saved home yet. Save one from the trip planner." + "Plan a trip". A home without a label shows "Saved location".
6. **Password row**: "Password" · "Change it with a link sent to your email." · "Change" sends the existing reset email (`POST /api/auth/forgot-password` with the user's own email; S17 edge-case Recommendation) and toasts "Reset link sent to {email}". No "Last changed" date.
7. **Change program UI**: "Change once" opens an inline edit card (same treatment as the name edit) with Department, Program and Intake year selects from `/api/structure`; "Continue" opens the drawn confirm dialog "Change your program?" → "Change program". After success: toast "Program changed", section shows the locked state, the shell's session is updated.
8. **Blocked people**: from `GET /api/blocks`; "Unblock" calls `DELETE /api/blocks/{id}` and removes the row with a toast "{name} unblocked". A removed user (`id: null`) is listed as "Removed user" without a button (known T-08 limit). Empty: "You haven't blocked anyone."
9. **Session**: `SessionProvider` gets `updateMe()` so the avatar initials and batch follow a name or program change without a reload.
10. **After deletion** the browser does a full load of `/login`.

## Shape

- `src/features/profile/`: `schemas.ts` (Zod), `rules.ts` (`decideProgramChange`), `service.ts` (Prisma + Supabase admin), `types.ts`; `ui/Profile.tsx` (sections as small components in the same folder).
- Routes: `src/app/api/me/route.ts` (+ PATCH, DELETE), `src/app/api/me/program-change/route.ts`, `src/app/api/trip/saved/route.ts`.
- Page: `src/app/(app)/profile/page.tsx` renders `<Profile />`.
- CSS block "Profile (T-14)" in `components.css`, tokens only.
- Error code `PROGRAM_LOCKED` added to `src/server/errors.ts`.

## Tests

Unit: schemas, `decideProgramChange`, `toSelfUser` new fields. Component: every S17 state with mocked fetch. Live API (`tests/api/profile.test.ts`, throwaway `t14-` students): name, program once then `422`, invalid combination, old post stays on old wall, saved home owner-only get/delete, delete account (login `401`, `/api/me` `401`, post author "Removed user", blocks and saved home gone). E2E (`tests/e2e/profile.spec.ts`): change program once then locked, axe on S17, phone and desktop.
