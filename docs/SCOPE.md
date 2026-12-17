# Scope

> Source: [`SPEC.md`](SPEC.md) §4, §13. All lines here are **Approved** unless labelled.

## In scope: Phase 1 (build 18–21 December 2026, evaluation 21 December)

| Module | Includes | Priority |
|---|---|---|
| Landing | Hero, three features, not-official note, sign up / log in, links to Trip and First things first | Must |
| Auth | 3-step signup with voucher upload, instant access, login, demo accounts, forgot password | Must |
| My batch | Batch wall, batchmates list | Must |
| Messaging | Requests (accept/decline/block), 1-to-1 text chat with Realtime | Must |
| Discover | Name search with department and batch filters | Must |
| Walls | General, department, batch; replies (2 levels), upvotes, accepted replies, points, sort, search, report | Must |
| Trip planner | 2 or 3 seeded areas, door to department, legs with source and last-checked date, save home | Must (single owner) |
| Home | Batch wall preview, requests count, saved trip, department wall preview | Must |
| Profile | Name, one-time program change, points, saved home, blocked users, log out, delete account | Must |
| Admin | Users (ban/unban, voucher view), reports queue, guide editor | Must |
| Navigation | Tab bar / sidebar, Messages badge, More, coming-soon cards | Must |
| First things first | Guide index and pages, admin editor | **Should** ("built last, if time allows") |

Priority words Must/Should are a **Recommendation** reading of the spec: the spec marks only First things first as "if time allows". Must = P0 and Should = P2 in ROADMAP.md.

## Out of scope for Phase 1 (Approved non-goals)

- Real or automated student verification (voucher is stored, not checked).
- Whole-city transport coverage; campus shuttle leg; student route corrections; route browser.
- Group chat, images in messages, typing indicators, read receipts, push notifications.
- Reporting private messages.
- Events, marketplace, lost and found, brand deals, GPA calculator, mentorship (coming-soon cards only).
- Native mobile app.
- Class and society representative roles, pinned notices, anonymous posting, interests, commute buddies.
- Transport data editor, statistics dashboard, brand and deals management.
- Dark mode (user confirmed light mode is fine for the 21st).

## Scope-change rule

Any change to this file requires explicit approval from the project owner (Asjal Amir) or the team. Record it in [`DECISIONS.md`](DECISIONS.md) and [`../CHANGELOG.md`](../CHANGELOG.md). AI agents must not expand scope on their own.
