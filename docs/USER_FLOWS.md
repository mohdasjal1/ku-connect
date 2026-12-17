# User flows

> Journeys J1–J7 are **Approved** (spec §10). Screen IDs (S01…) refer to [`../design/SCREEN_INVENTORY.md`](../design/SCREEN_INVENTORY.md). Exported references are in [`../design/screens/`](../design/screens/).

## J1. Fresher meets their batch (headline flow)

| Step | Screen | Action | Result | FR |
|---|---|---|---|---|
| 1 | S01 Landing | Tap "Sign up" | S03 step 1 | FR-001 |
| 2 | S03 Signup | Enter name, email, password; pick UBIT, BSCS, 2027; upload voucher | Account active | FR-002, FR-003 |
| 3 | S06 Batch wall | Sees "BSCS 2027, 12 members"; empty wall; posts "Who's joining? Say hi." | Post appears at once | FR-009 |
| 4 | S08 Post detail | Another fresher replies; first fresher taps their name, sends a request | Request created | FR-011 |
| 5 | S11 Requests → S12 Chat | Second fresher accepts; both chat live | Live chat | FR-012, FR-013 |

## J2. Connect across departments
S13 Discover → filter "Pharmacy" → "Message" → write one message → request sent. Receiver: S11 Requests → Accept / Decline / Block. On decline nothing changes for the sender (BR-006).

## J3. Ask a question
S10 Walls → switch to department wall → S09 New post with "This is a question" → S08: a senior replies, others upvote → asker taps "Accept" → senior +10 points plus +2 per upvote (FR-023). General questions go on the general wall.

## J4. Plan the trip home
S14 Trip → drop pin in a seeded area → destination = own department → options (e.g. walk 6 min, W-11 to NIPA, Point 6 to Silver Jubilee Gate, walk 18 min to UBIT) → Save → appears on S05 Home → switch to "KU to home".

## J5. Visitor checks the route before signing up
S01 → S14 (visitor state) → pick department, drop pin → options → "Save" prompts signup (FR-030).

## J6. Admin handles a report
Student reports a reply (S08) → admin opens S21 Reports → "Remove content" → if abuse continues, S20 Users → Ban.

## J7. Student blocks someone
S12 (request or chat) → "Block" → confirm → sender can no longer message them and no longer sees them in lists (BR-007).

## Additional flows (Recommendation: derived from spec, not drawn as journeys)

| Flow | Steps | Screens |
|---|---|---|
| Log in with a demo account | S02 → tap a demo account → S05 Home (admin account → S20) | S02 |
| Forgot password | S04 → email → "Link sent" → email link → set new password (S24, undesigned) → S02 | S04, S24 |
| Change program once | S17 → "Change program" → confirm → batch/department updated → state "Program locked" | S17 |
| Delete account | S17 → "Delete account" → confirm → signed out → content shows "Removed user" | S17 |
| Unblock | S17 → Blocked users → "Unblock" | S17 |
| Edit or delete own post | S08 ⋯ menu → Edit (S09 edit variant) / Delete (disabled if accepted answer) | S08, S09 |
| Coming soon | S18 More → any coming-soon card → S19 | S18, S19 |

## Feature dependencies

```
Simplified view. ROADMAP.md is the single source for task dependencies.
Seed + auth (T-02, T-03) ─┬─> Walls API (T-05) ───────> Walls UI (T-06, needs shell T-04) ─┐
                          ├─> Messaging API (T-08) ──> People (T-07) + Messaging UI (T-09) ─┼─> Home (T-13)
                          ├─> Profile (T-14, needs T-08, T-11)                              │
                          └─> Admin (T-15 → T-16, T-17)                                     │
Trip research (T-10, research from day 1, seeding needs T-02) ─> Engine (T-11) ─> UI (T-12) ┘
```

## Edge cases

Approved (spec §12), with screen/state mapping:

| Situation | Expected behaviour | Screen / state |
|---|---|---|
| First in their batch | Empty-state prompt; batchmates list shows only them | S06 "Empty wall" |
| Wrong batch picked | Change once in Profile; second attempt blocked with explanation | S17 "Change program", "Program locked" |
| Same names | Department and batch shown beside the name everywhere | Identity component |
| Request to someone who blocked the sender | Appears sent; never delivered | S13 "Request sent" |
| Both request each other | Treated as accepted; chat opens for both | S12 "Live chat" |
| Second message before acceptance | Input disabled, "Waiting for them to accept" | S12 "My request pending" |
| Re-request within 7 days | Message button disabled, "You can't message this person right now" | Not drawn (Q-06g) |
| 21st request in a day | "Daily request limit reached" | S13 "Daily limit" |
| Upvote own post | Upvote button not shown | S08 (prototype differs, see Q-03) |
| Delete question with accepted reply | Delete disabled; edit allowed | S08 "Post menu open" |
| Reported content | Stays visible until admin acts | S08 "Reported" |
| Banned user's old posts | Author shown as "Removed user" | S08, S06 |
| Deleted account | Same as banned; conversations closed | S17 "Delete account" |
| Home outside seeded areas | "We don't cover this area yet" + gate-to-department walk | S14 "Area not covered" |
| Department without walking data | Trip ends at gate with "Walking directions coming soon" | Not drawn (Q-06f) |
| Area name not recognized | Ask to drop a pin | Not drawn (Q-06f) |
| Voucher too large / wrong type | Clear error; JPG, PNG, PDF up to 5 MB | S03 "File too big" |
| Lost connection in chat | "Not sent, tap to retry" | S12 "Message failed" (copy differs, Q-04) |
| Supabase paused | Team opens dashboard before demos | Operational (T-20) |
