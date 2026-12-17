# Requirements

> Derived from the approved spec [`SPEC.md`](SPEC.md) (§8 features F1–F12, §9 rules BR1–BR18, §14 acceptance criteria AC1–AC26). Requirement IDs (FR-xxx, NFR-xxx) are new labels for traceability only; they add **no** new behaviour. Where a line is not directly from the spec it is labelled **Recommendation** or **Assumption**.

ID legend: **F** = spec feature, **BR** = business rule ([`BUSINESS_RULES.md`](BUSINESS_RULES.md)), **S** = screen ([`../design/SCREEN_INVENTORY.md`](../design/SCREEN_INVENTORY.md)), **T** = task ([`../ROADMAP.md`](../ROADMAP.md)), **AC** = spec acceptance criterion.

## 1. Functional requirements

| ID | Requirement (Approved unless labelled) | Spec | Rules | Screens | Tasks | AC |
|---|---|---|---|---|---|---|
| FR-001 | Landing page with hero "Meet your batch before day one", three headline features, Sign up / Log in, links to Trip and First things first, and the note "KU Connect is a student project and is not an official University of Karachi service." | F1 | — | S01 | T-04 | AC25 |
| FR-002 | Signup in 3 steps: (1) name, email, password; (2) faculty, department, program, intake year from seeded dropdowns; (3) fee voucher upload. Account is active immediately; student lands on My batch. | F2 | BR1 | S03 | T-03 | AC1 |
| FR-003 | Signup rejects a duplicate email and a voucher that is not JPG, PNG or PDF, or is over 5 MB. | F2, §12 | — | S03 | T-03 | AC2 |
| FR-004 | The voucher is stored in a private bucket readable only by the admin. It is not checked in Phase 1. | F2, §6 | — | S03, S20 | T-02, T-03, T-15 | AC16 |
| FR-005 | Login with email and password. A banned student cannot log in. | F2 | BR15 | S02 | T-03 | AC22 |
| FR-006 | The login page lists seeded demo accounts across several departments and batches with one-click sign-in. | F2 | — | S02 | T-03 | AC3 |
| FR-007 | "Forgot password" sends Supabase's built-in reset email. The student can then set a new password. | F2 | — | S04, S24 (undesigned) | T-03 | — |
| FR-008 | A batch is one program plus one intake year; a student belongs to exactly one batch and one department. The batch header shows batch name and member count. | F3 | BR2 | S06 | T-02, T-06 | — |
| FR-009 | Batch wall: batchmates post (title required), reply (two levels), upvote; newest first by default; empty state prompts the first post. | F3, F6 | BR10, BR16 | S06, S08, S09 | T-05, T-06 | AC5, AC6 |
| FR-010 | Batchmates list: every member's name, department and batch with a "Message" button. | F3 | BR3, BR7 | S07 | T-07 | AC14 |
| FR-011 | A first message to another student creates a request containing exactly one message; the sender cannot send more until it is accepted ("Waiting for them to accept"). | F4 | BR4 | S12, S13 | T-08, T-09 | AC10 |
| FR-012 | Inbox has Chats (accepted) and Requests (incoming, pending) tabs. A request shows sender name, department, batch; the receiver can Accept, Decline or Block. | F4 | BR4 | S11, S12 | T-08, T-09 | AC11 |
| FR-013 | After acceptance both can send text freely; new messages appear live in an open chat within 3 seconds without refresh. | F4 | — | S12 | T-08, T-09 | AC12 |
| FR-014 | Decline: the sender is not told and cannot request that person again for 7 days ("You can't message this person right now"). | F4, §12 | BR6 | S12, S13, S07 | T-08, T-09 | AC13 |
| FR-015 | Block: no messages or requests either way; each disappears from the other's people lists and search; wall content stays visible; messaging a blocker fails silently. | F4 | BR7 | S12, S13, S07, S17 | T-07, T-08, T-09, T-14 | AC14 |
| FR-016 | At most 20 new message requests per student per day; the 21st is refused with "Daily request limit reached". | §12 | BR8 | S13 | T-08 | AC15 |
| FR-017 | If two students request each other, the second request accepts the first and the chat opens for both. | §9, §12 | BR5 | S12 | T-08 | — |
| FR-018 | Discover: search all students by name with department and batch filters; results show name, department, batch and "Message". Blocked users never appear. | F5 | BR3, BR7 | S13 | T-07 | AC14 |
| FR-019 | Three walls share one post system: general (every student), department (own department only), batch (own batch only). Admin reads all. Opening another department's wall URL shows "You don't have access". | F6 | BR9 | S10, S06, S25 (undesigned) | T-05, T-06 | AC4 |
| FR-020 | A post has a required title (max 150), body (max 2,000), up to 3 optional tags and an optional "This is a question" flag. Authors can edit or delete their own posts and replies. Deleting a post deletes its replies. | F6 | BR12, BR13, BR16 | S09, S08 | T-05, T-06 | — |
| FR-021 | Replies (max 1,000) and replies to a reply; no third level. | F6 | BR16 | S08 | T-05, T-06 | AC6 |
| FR-022 | One upvote per student per post or reply, not on own content; a second tap removes it; own content shows no upvote button. | F6 | BR10 | S06, S08, S10 | T-05, T-06 | AC7 |
| FR-023 | On a question, only the asker can mark one reply accepted and can change it later. Points: +10 to the author of an accepted reply, +2 per upvote received. Points show next to the name on walls only. A question with an accepted reply cannot be deleted. | F6 | BR11, BR12 | S08 | T-05, T-06 | AC8 |
| FR-024 | Sort by Newest or Most upvoted; search by title and tag within a wall. | F6 | — | S10, S06 | T-05, T-06 | AC9 |
| FR-025 | A student can report a post or reply once. Reported content stays visible until the admin removes it. | F6 | BR14 | S08, S21 | T-05, T-06, T-16 | AC23 |
| FR-026 | Trip planner input: home location (area name or map pin), destination department (default own; visitors pick), direction "Home to KU" / "KU to home". | F7 | — | S14 | T-12 | AC18 |
| FR-027 | Up to 3 options ranked by estimated total time, then fewest changes; each lists every leg (walk/chingchi, public bus, KU point with pickup window and fare, walk from gate) with total time, total fare and a map. Graph + Dijkstra in an API route, cached. | F7 | — | S14 | T-10, T-11, T-12 | AC18 |
| FR-028 | Each leg shows its source and last checked date; data from 2024 or earlier shows "may have changed". | F7 | BR17 | S14 | T-11, T-12 | AC19 |
| FR-029 | Outside seeded areas: "We don't cover this area yet" plus the gate-to-department walk. Unrecognized area name: ask to drop a pin. Department without walking data: end at the gate with "Walking directions coming soon". | F7, §12 | — | S14 | T-11, T-12 | AC20 |
| FR-030 | A visitor can use the planner; saving requires signup. | F7 | — | S14 | T-12 | AC21 |
| FR-031 | A student can save their home location and trip; the saved home is private and never shown to another student. | F7 | BR18 | S14, S05, S17 | T-12, T-13, T-14 | AC16 |
| FR-032 | First things first: team-written guide pages, read-only for everyone (built last, if time allows). | F8 | — | S15, S16 | T-17 | — |
| FR-033 | Home: new posts on batch wall, pending requests count, saved trip (or prompt), recent department wall posts. | F9 | — | S05 | T-13 | — |
| FR-034 | Profile: edit own name; change department/program/intake **once**; own points; saved home (edit/remove); blocked users (unblock); log out; delete account (content stays as "Removed user"; conversations closed). | F10, §12 | BR2, BR15 | S17 | T-14 | — |
| FR-035 | Admin users: search, view (name, email, department, batch, signup date, voucher image), ban, unban. Only the admin can open admin pages. | F11 | BR15 | S20 | T-15 | AC22, AC24 |
| FR-036 | Admin reports queue: each reported post/reply with report count; "Remove content" (disappears for everyone) or "Dismiss". | F11 | BR14 | S21 | T-16 | AC23 |
| FR-037 | Admin First things first editor: create, edit, delete guide pages. | F8, F11 | — | S22 | T-17 | AC24 |
| FR-038 | Navigation: phone bottom tabs Home, My batch, Walls, Trip, More; desktop left sidebar with the same items; Messages icon with pending-request badge on every page header; More lists First things first, Profile and coming-soon cards (Events, Marketplace, Lost and found, Student deals, GPA calculator, Mentorship). Unbuilt modules show the coming-soon page, never an error. | F12 | — | S18, S19, all | T-04 | AC25 |
| FR-039 | Not found / error page with a friendly message and a link home. | P25 | — | S23 | T-04 | AC25 |
| FR-040 | Visibility rule: other students see only name, department and batch. No photo, bio, email, phone or home location anywhere. | §7.3 | BR3, BR18 | all | T-18 | AC16 |
| FR-041 | Banned or deleted users' content remains with the author shown as "Removed user". | §12 | BR15 | S06, S08, S10 | T-05, T-15 | AC22 |

## 2. Non-functional requirements

| ID | Requirement | Label | AC / source |
|---|---|---|---|
| NFR-001 | Every page usable at 360 px wide and at desktop width; sidebar replaces tab bar from 960 px. | Approved | AC26, design system |
| NFR-002 | Accessibility: text contrast at least 4.5:1, control borders 3:1, visible focus ring (2 px paper gap + 2 px green), touch targets at least 44×44 px, colour never the only cue, motion off under `prefers-reduced-motion`. | Approved (design system) | `../design/DESIGN_SYSTEM.md` |
| NFR-003 | Target WCAG 2.1 AA for all screens. | Recommendation | — |
| NFR-004 | Security: database policies deny direct browser writes to every table; the browser may read Message rows only for its own conversations; all business rules enforced server-side in API routes. | Approved | AC17, spec §6 |
| NFR-005 | Privacy: no page or API response available to a student contains another student's email, voucher or home location. | Approved | AC16 |
| NFR-006 | Live message delivery within 3 seconds. | Approved | AC12 |
| NFR-007 | Pages show a skeleton within 1 s on a mid-range phone; LCP under 2.5 s on 4G for main pages. | Recommendation | — |
| NFR-008 | Free plans only (Supabase, Vercel, map tiles). | Approved | spec §5 |
| NFR-009 | No secrets in the repository; all keys via environment variables; service-role key server-only. | Team rule (project owner's handoff instructions; not in spec) | `../development/SETUP_GUIDE.md` |
| NFR-010 | Never present KU Connect as official: no KU crest, logo or official colours. | Approved | spec §4, design system |
| NFR-011 | Supported browsers: latest Chrome on Android, Safari on iOS 16+, latest desktop Chrome, Edge, Firefox, Safari. | Recommendation | — |
| NFR-012 | TypeScript strict mode; lint, typecheck, tests and build pass before a task is DONE. | Recommendation | `../development/DEFINITION_OF_DONE.md` |
| NFR-013 | Architecture keeps a later mobile app possible: same API routes, no business logic only in React components. | Approved (spec §5 "same backend") | — |

## 3. Validation rules (Approved unless labelled)

| Field | Rule | Message (copy) |
|---|---|---|
| Email (signup) | Valid email; unique | Spec: duplicate email rejected. Prototype copy is in S03 "Email taken" state. |
| Password | At least 8 characters (approved signup design S03 help text). Set the same minimum in Supabase Auth settings. | "At least 8 characters." |
| Name | Required. Max length not specified. | Recommendation: 2–60 characters. |
| Faculty, department, program, intake | Required; chosen from seeded lists | — |
| Voucher | JPG, PNG or PDF; max 5 MB | "JPG, PNG or PDF, up to 5 MB" |
| Post title | Required, max 150 characters | S09 "Missing title" state |
| Post body | Max 2,000 characters. Required? Spec does not say. | Assumption: body required. See OPEN_QUESTIONS Q-12. |
| Tags | Up to 3 optional | — |
| Reply | Max 1,000 characters, required | — |
| Message | Max 1,000 characters, required | — |
| Request per day | Max 20 | "Daily request limit reached" |

## 4. Exceptions and edge cases

See spec §12 (reproduced with screen mapping in [`USER_FLOWS.md`](USER_FLOWS.md#edge-cases)).

## 5. Traceability

The full matrix Requirement → Flow → Screen → Component → Task → AC is in [`../design/SCREEN_INVENTORY.md#traceability-matrix`](../design/SCREEN_INVENTORY.md#traceability-matrix).
