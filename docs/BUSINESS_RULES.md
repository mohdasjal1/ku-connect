# Business rules

> Source: [`SPEC.md`](SPEC.md) §9 (BR1–BR18), all **Approved**. The new IDs BR-001… map one-to-one to the spec's BR1… so both spellings are valid in commits and tasks. The "Enforced in" column is a **Recommendation** for where each rule lives in code (all rules are enforced server-side in API routes, per the approved Hybrid C architecture).

| ID | Rule | Enforced in (Recommendation) | UI behaviour | Tasks | AC |
|---|---|---|---|---|---|
| BR-001 | Signup activates the account immediately. No admin approval in Phase 1. | Signup API; Supabase "Confirm email" **off** (see OPEN_QUESTIONS Q-07) | Lands on My batch | T-03 | AC1 |
| BR-002 | A student belongs to exactly one batch and one department. They may change them once. Old posts stay on the old walls. | Profile API (`batchChanged` flag) | Profile "Change program" then "Program locked" state (S17) | T-14 | — |
| BR-003 | Other students see only name, department and batch. | Every API response shaper (a single `toPublicUser()` serializer) | Identity component | T-02, T-18 | AC16 |
| BR-004 | A conversation starts as a request with exactly one message. No further messages until the receiver accepts. | Messages API | Composer disabled: spec "Waiting for them to accept", screens "Waiting for {name} to accept" (Q-27) | T-08, T-09 | AC10 |
| BR-005 | If two students request each other, the second request accepts the first and the chat opens for both. | Request API (check reverse pending request) | Chat opens | T-08 | — |
| BR-006 | A declined sender may not request the same person again for 7 days and is not told about the decline. | Request API (`declinedAt` + 7 days) | Message button disabled with "You can't message this person right now" (spec §12) | T-08, T-09 | AC13 |
| BR-007 | A block stops messages and requests both ways and hides each from the other's people lists and search. Wall content stays visible. Messaging a blocker fails silently. | Messages API, People API, Discover query | Blocked users absent; send to blocker appears sent | T-07, T-08 | AC14 |
| BR-008 | A student may send at most 20 new message requests per day. | Request API + RequestLog | Spec copy "Daily request limit reached"; the S13 "Daily limit" state words it differently (Q-28) | T-08 | AC15 |
| BR-009 | Department walls are visible only to that department's students (and the admin). | Walls API scope check; page guard | "You don't have access" | T-05, T-06 | AC4 |
| BR-010 | One upvote per student per post or reply, not on their own content. | Votes API + unique constraint | No upvote button on own content | T-05, T-06 | AC7 |
| BR-011 | Only the asker can accept a reply, and only on a post flagged as a question. | Accept API | "Accept" only for asker on question | T-05, T-06 | AC8 |
| BR-012 | A question with an accepted reply cannot be deleted, only edited. | Posts API | Delete disabled | T-05, T-06 | — |
| BR-013 | Deleting a post deletes its replies. | Posts API / FK cascade | — | T-05 | — |
| BR-014 | A student can report a post or reply once. Reported content stays visible until the admin removes it. | Reports API + unique constraint | "Reported" state (S08) | T-05, T-16 | AC23 |
| BR-015 | A banned student cannot log in. Their content remains, shown as "Removed user". | Auth check on every request; serializer | Login "Banned account" state (S02) | T-03, T-15 | AC22 |
| BR-016 | Text limits: posts 2,000 characters; replies and messages 1,000; titles 150. | Shared validation schema used by API and forms | Inline counters/errors | T-05, T-08 | — |
| BR-017 | Every transport leg shows its source and last checked date. Data from 2024 or earlier shows "may have changed". | Trip API returns `source`, `lastChecked`, `stale` | RouteLeg source line | T-11, T-12 | AC19 |
| BR-018 | The exact home location is never shown to any other student. | SavedHome readable only by owner; never serialized for others; admin cannot see it either (spec §7.2) | — | T-12, T-18 | AC16 |

## Derived rules from the spec (Approved; spec §8 and §12)

| ID | Rule | Source |
|---|---|---|
| BR-019 | Points: +10 to the author of an accepted reply; +2 per upvote received on posts or replies. Changing the accepted reply moves the +10. Removing an upvote removes the +2. | F6 (the "moves"/"removes" part is a **Recommendation**: the spec implies it but does not say it) |
| BR-020 | Points show next to the name on walls only. | F6 |
| BR-021 | Replies go two levels deep at most. | F6, AC6 |
| BR-022 | Up to 3 tags per post. | F6 |
| BR-023 | Deleted account behaves like banned: content stays as "Removed user"; conversations closed. | §12 |
| BR-024 | Voucher: JPG, PNG or PDF up to 5 MB. | F2, §12 |
| BR-025 | Trip options: at most 3, ranked by estimated total time, then fewest changes. Walking edges under 500 m only. Changing vehicle adds a penalty. | F7 |
| BR-026 | Point data from June 2025 is not 2024-or-earlier, so it does **not** show "may have changed". DAR Lab data (October 2024) **does**. | BR17 applied to spec §5 data |

## Open points about rules

See [`OPEN_QUESTIONS.md`](OPEN_QUESTIONS.md): vehicle-change penalty value (Q-09), whether a reported item can be reported again after "Dismiss" (Q-13), and what "conversations closed" means for the other participant (Q-14).
