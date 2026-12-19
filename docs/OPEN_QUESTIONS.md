# Open questions, contradictions and gaps

Found during the handoff review of the approved spec ([`SPEC.md`](SPEC.md)), the approved design system and the approved screen prototypes. **Nothing here has been silently resolved.** Each item has a recommended default so work is not blocked; the default applies only once the owner confirms it (record the answer in [`DECISIONS.md`](DECISIONS.md) and move the item to "Resolved").

Precedence until resolved: **spec > approved screens > design-system README > this package's recommendations** (see [`../CLAUDE.md`](../CLAUDE.md#3-when-docs-and-code-disagree)).

Severity: **High** = affects data model, security or a demo flow; **Medium** = visible behaviour or copy; **Low** = cosmetic or process.

## A. Contradictions between approved artefacts

| ID | Severity | Issue | Where | Recommended default | Status |
|---|---|---|---|---|---|
| Q-01 | High | Admin Reports prototype shows "Reasons given: Abusive (2), Spam (1)". The spec's Report entity and F6 have **no reason** field; reporting is one tap. | S21 vs spec §8 F6, §15 | Follow spec: no reasons; hide the line. Adding reasons would be a new requirement. | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-02 | Medium | Own chat bubbles: approved screens use solid **green with white text**; design-system MessageBubble README and `green-soft` token note say own bubbles are **green-soft with ink text**. | S12 vs `design/design-system/components/MessageBubble/README.md` | Follow the approved screens (approved later than the design system) and update the design-system note. Both pass contrast. | Pending |
| Q-03 | High | Post detail prototype shows upvote buttons on the asker's own post and own reply. BR10/AC7: own content shows no upvote button, only the count. | S08 vs BR-010, AC7 | Follow spec: count only on own content. Prototype is wrong here. | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-04 | Low | Failed-message copy differs: spec "Not sent, tap to retry"; DS README "Not sent · Tap to retry"; prototype "Not sent. Try again". | S12, spec §12 | Use the spec wording "Not sent, tap to retry". | Pending |
| Q-27 | Low | "Waiting" copy: spec §12 says "Waiting for them to accept"; design-system README and prototype say "Waiting for {name} to accept". | Use the name version from the approved screens (more specific, same meaning); confirm. | Team | Pending |
| Q-28 | Low | Daily-limit copy: spec §12 says "Daily request limit reached"; the S13 prototype says "You've sent 20 requests today…". | Use the spec wording as the headline, keep the prototype's explanation as the second line; confirm. | Team | Pending |
| Q-32 | Low | Control heights: the approved auth screens draw inputs and primary buttons 48 px tall; the design-system `kc-btn`/`kc-input` and tokens (`button-height`) say 44 px. | S02/S03/S04 vs DESIGN_TOKENS `size.button-height` | Built with the tokens (44 px, still ≥ 44 px target). Change the token to 48 px only if the team prefers the screen look everywhere. | Pending (raised T-03, 2026-12-18) |
| Q-33 | Low | Demo account sub lines: S02 shows full names for some departments ("Mass Communication", "Business Administration") and short ones for others ("UBIT"). The API returns `department.shortName` (PublicUser) for all, so the page shows "Mass Comm", "Business Admin". | S02 vs API_CONTRACTS PublicUser | Keep the short names (one rule everywhere), or change the seeded `shortName` values to the full names if the team prefers the screen copy. | Pending (raised T-03, 2026-12-18) |
| Q-34 | Low | Signup shows batchmate counts ("42 batchmates have already joined", "You're batchmate number 43"). No API returns this, and a count before signup reveals batch sizes to visitors. | S03 step 2 and success | Left out in T-03 (no contract). Add `memberCount` to `GET /api/structure` or the signup response later if wanted. | Pending (raised T-03, 2026-12-18) |
| Q-35 | Low | S01 landing shows sample people ("Hira Khan", "Muhammad Ali Shah"), a sample question and a sample route with fares. They are illustrations, not data. | S01 | Kept as labelled illustrations (MOCK in `src/app/page.tsx`); replace with real counts or a screenshot later if the team prefers. | Pending (raised T-04, 2026-12-19) |
| Q-36 | Medium | API latency: every call does an Auth check and several database round trips to the Mumbai project. From a laptop in Karachi a message send takes 1–2 s; on Vercel's default US region it would be slower. | All pages; AC12 | Set the Vercel function region to Mumbai (`bom1`) at deploy (T-20). Optional later: verify the session with `getClaims()` (local JWT check) instead of `getUser()` to save one round trip (security change, needs the lead dev's OK). | Pending (raised T-09, 2026-12-19) |
| Q-37 | Low | Can the admin post, reply or vote on the **General** wall? The permissions matrix says "Yes"; API_CONTRACTS §2 says writes are "Student" only, and Q-06d hides New post/reply/vote for the admin. | `USER_ROLES_AND_PERMISSIONS.md` row "general wall" vs API_CONTRACTS §2 | Admin read-only on every wall (implemented in T-05, D-219). Allowing it later is one role check in `assertWrite`. | Pending (default applied) |
| Q-38 | Low | S17 "Delete account" dialog says "Your messages and saved trip are deleted", but the spec (edge cases: "Deleted account: same as banned; content stays as \"Removed user\"; conversations closed") and Q-14's default keep the chat readable for the other person. | `design/screens/S17-profile/*--04-delete-account.png` vs `docs/SPEC.md` edge cases, Q-14 | Keep messages (spec wins over screens); dialog copy: "You'll be logged out and can't log back in. Your saved home is deleted and your chats are closed." (implemented in T-14, D-222). | Pending (default applied) |
| Q-22 | Medium | Spec header says "Date 17 December 2026" and "approved by the team, 18 December 2026" (a future date when this package was made on 17 December). The project owner approved the spec in the design conversation on 17 December; full team sign-off is not recorded. | SPEC.md header | Treat the spec as approved by the project owner; record the team sign-off (who, when) in DECISIONS.md and fix the header date. | Pending |

## B. States or screens with no approved design

| ID | Severity | Gap | Recommended default | Status |
|---|---|---|---|---|
| Q-06a | Medium | **S24 Set new password** page after the reset email link. | Single-card auth layout like S04 with two password fields; reuse Field + Button. | Pending |
| Q-06b | High | **S25 "You don't have access"** (AC4, AC24). | StateBlock (lock icon in green-soft circle), title "You don't have access", one line, button "Go to Home", inside the normal app shell. | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-06c | Medium | Visitor layout for Trip and First things first: prototypes show the logged-in shell (sidebar/tab bar, avatar) even in the Trip "Visitor" state. | Visitors get the landing header (wordmark, Log in, Sign up) and no tab bar; content identical. | Pending |
| Q-06d | Medium | Admin read-only view of other departments' walls (spec permission matrix). | Reuse S10 with a department picker in the admin sidebar; hide New post, reply, vote. | Pending (T-06: admin reads General and any department URL read-only; the picker is not built, D-221) |
| Q-06e | Low | Edit-post variant of S09 (title "Edit post", button "Save changes", wall selector locked). | As described. | **Applied as default** in T-06 (D-221), 2026-12-19 |
| Q-06f | Medium | Trip states "Walking directions coming soon" and "Area not recognized, drop a pin". | Notice (info) inside the results column, reuse S14 "Area not covered" layout. | Pending |
| Q-06g | Medium | Message button disabled with "You can't message this person right now" (7-day cooldown). | Disabled `kc-btn-sm` plus meta text under the name. | Pending |

## C. Missing information or decisions

| ID | Severity | Question | Recommended default | Owner | Status |
|---|---|---|---|---|---|
| Q-05 | Medium | Home says "Classes start in 21 days". No start date exists in the spec. | Config value `NEXT_PUBLIC_CLASSES_START_DATE` (YYYY-MM-DD); hide the sentence if unset. | Team | Pending |
| Q-07 | High | BR1 needs instant activation, but Supabase Auth requires email confirmation by default. Supabase's built-in email sender is rate-limited on free plans (affects "Forgot password"). | Turn **off** "Confirm email" in the Supabase project. Accept the built-in sender's limit for the demo; test reset with a team inbox. | Backend owner | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-08 | High | One-click demo sign-in (AC3) must not put passwords in client code or the repo. | Server route `POST /api/auth/demo-login` enabled only when `DEMO_LOGIN_ENABLED=true`; demo passwords live only in server env; seed reads them from env. Disable after evaluation. | Backend owner | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-09 | Medium | Trip engine constants not in spec: vehicle-change penalty, walking speed, what "covered" means for a pin (radius). | Penalty 5 min, walking 80 m/min, area radius per `Area.radiusM`; trip owner confirms. | Trip owner | Pending |
| Q-10 | High | Map library and tile provider for the trip map (and pin drop) are not decided; adds a dependency. | Leaflet + OpenStreetMap tiles with attribution (free). Approved (D-019): may be installed in T-12. | Team | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-11 | High | Which departments, batches and areas are seeded (spec open items). | Seed at least the departments used by the demo accounts: UBIT (BSCS), Pharmacy (PharmD), Mass Communication (BS), Business Administration (BBA), plus Applied Physics shown in admin list. | Team + trip owner | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-12 | Low | Is the post body required? Spec gives a 2,000 limit only. | Body required (prototype always shows a body; "Missing title" is the only drawn error). | Team | **Applied as default** in T-05 (D-220), 2026-12-19; team may still change it |
| Q-13 | Low | After the admin dismisses a report, can the same student report the same item again? | No: "once per item" means once ever. | Team | **Applied as default** in T-05 (D-220), 2026-12-19; team may still change it |
| Q-14 | Low | "Conversations closed" on account deletion: what does the other person see? | Chat stays readable, other party shown as "Removed user", composer disabled. | Team | Pending (default applied: T-08 closes the chat; T-14 keeps the messages, D-222) |
| Q-15 | Medium | Admin guide editor (S22) shows **Section**, **Last checked** and **Markdown** content; spec GuidePage has only title, body, order. | Add `slug`, `section`, `summary`, `lastChecked` as optional fields; store body as Markdown. Rendering Markdown needs a library (see Q-21). | Team | Pending |
| Q-16 | Medium | Test tooling is not in the spec. | Vitest + React Testing Library (unit/component), Playwright (e2e, responsive), axe-core via `@axe-core/playwright` (accessibility). Approve before install. | Team | **Approved** 2026-12-18 (D-200); Vitest pinned to 4.x for Node 22 (D-201) |
| Q-17 | Low | Does the admin account belong to a batch? | No: `batchId` nullable for ADMIN only. | Backend owner | **Approved** 2026-12-18 (D-200) |
| Q-18 | Low | Chat on phone shows both the app top bar and the chat header (two bars). | Keep exactly as designed for Phase 1 (preserve approved design). Revisit later. | Team | Pending |
| Q-19 | Medium | Member assignment to features (spec open item). | Suggested split in [`../ROADMAP.md`](../ROADMAP.md#suggested-team-split-recommendation-only); team decides. | Team | Pending |
| Q-20 | Medium | Signup step 3 uploads a voucher, but the private bucket needs an authenticated user. What if upload fails after the account is created? | One multipart `POST /api/auth/signup`: server creates the auth user, uploads the voucher, creates `User`; on upload failure delete the auth user and return the error. | Backend owner | **Approved** 2026-12-18 (D-200) |
| Q-21 | Low | Markdown rendering library for guide pages. | `react-markdown` without raw HTML (safe by default). Approve before install. | Team | Pending |
| Q-23 | Low | Validation library for shared request/form schemas. | Zod. Approve before install. | Team | **Approved** 2026-12-18 (D-200) |
| Q-24 | Medium | Fee voucher verification automation (spec open item). | Out of scope for Phase 1. | Team | Out of scope |
| Q-26 | High | The approved login screen offers one-click sign-in as **Admin**. On a public deployment with demo login on, any visitor becomes admin and could ban users or open real students' vouchers. | Demo admin one-click only on a demo-only Supabase project with seed users and no real signups; on any deployment that real students use, hide the Admin demo row (keep student demo rows) and turn `DEMO_LOGIN_ENABLED` off after the evaluation. | Team | **Approved** (default accepted by project owner, 2026-12-17, D-019) |
| Q-29 | Medium | The approved login screen says "Demo data is made up. Accounts reset every night." No reset job exists in the spec. | Either add a small nightly re-seed (Vercel cron, needs approval) or change the copy to "Demo data is made up." Default: change the copy (no new scope). | Team | Pending |
| Q-30 | Low | A request after the 7-day cooldown: the proposed schema keeps one Conversation row per pair. | Reuse the row: set `status = REQUESTED`, new `requesterId`, clear `declinedAt`, keep old messages hidden from the new request view. BR-005 applies only to `REQUESTED` rows. | Backend owner | **Resolved** 2026-12-19 (D-212): default taken; the old request message is deleted rather than hidden |
| Q-31 | Medium | Database naming: Realtime filters and RLS SQL need the real table/column names. | Map Prisma models to snake_case tables and columns (`@@map("messages")`, `@map("conversation_id")`), as written in DATABASE_REQUIREMENTS. | Backend owner | **Approved** 2026-12-18; implemented in T-02 (D-204) |
| Q-25 | Medium | Confirm W-11, D-7 and nearby buses exist in the DAR Lab dataset; walking times gate → department (spec open items). | Trip owner researches in T-10. | Trip owner | Pending |

## D. Prototype-only content (not requirements)

- The dark "Prototype state" bar at the top of every exported screen and prototype is a **review tool**. Do not build it.
- All names, emails, messages, routes, fares and counts in the prototypes are **fictional sample data**. Phone numbers use 555. Trip fares and times in S14 are illustrative until T-10 delivers real data.
- Sample emails in the prototypes (e.g. `hira.khan@gmail.com`) are invented for the mock-ups and kept unchanged to preserve the approved designs. **Do not reuse them in seed data**: real people could own such addresses. Seed and tests must use `@example.com` addresses (reserved for documentation).
- Prototype HTML is **reference only**; do not copy it as production code (it uses inline styles and CSS radio hacks for states).

## Resolved

_None yet._ Move items here with the date, the decision and who made it.
