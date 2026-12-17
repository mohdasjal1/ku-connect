# Project overview

> Source of truth: [`docs/SPEC.md`](SPEC.md) (the approved product specification, v1.0). This file is a summary with cross-references. If this file and `SPEC.md` disagree, `SPEC.md` wins and the disagreement must be logged in [`OPEN_QUESTIONS.md`](OPEN_QUESTIONS.md).

Status labels used across this package: **Approved** (decided by the team, in the spec or in an approved design), **Recommendation** (proposed by the handoff author, not yet approved), **Assumption** (believed true, needs confirmation), **Pending** (an open decision), **Out of scope** (not in Phase 1).

## 1. What KU Connect is (Approved)

**"Meet your batch before day one."**

KU Connect is a verified, KU-only, mobile-first web app built by a four-member final-year (FYP-II) team at UBIT, University of Karachi. It helps a new University of Karachi student:

1. find and connect with their batchmates before their first day,
2. ask questions and get answers from seniors and other students,
3. work out exactly how to get from home to their department, by KU point, public bus and chingchi.

KU Connect's job ends where WhatsApp starts. It introduces students before day one; afterwards they may move to WhatsApp, and that is fine.

KU Connect is a student project. It is **not** an official University of Karachi product and must never look like one (no KU crest, logo or official colours).

## 2. Problem (Approved, spec §2)

- Freshers arrive knowing nobody; batch WhatsApp groups form only after day one.
- KU has 41,000+ students in 53 departments on a 1,279-acre campus with about 33 point buses. Many students commute by public bus (W-11, D-7) or chingchi.
- Most commuters arrive at Silver Jubilee Gate; some departments are a 15 to 20 minute walk from there.
- Campus information lives in scattered WhatsApp groups and word of mouth.

## 3. Audience (Approved, spec §3)

| User | Phase 1 priority |
|---|---|
| Fresher (before orientation) | Primary |
| Junior and senior students (answer questions) | Secondary |
| Commuting students | Primary (trip planner) |
| Admin (one team member) | Required |
| FYP evaluators (21 December 2026) | Audience for Phase 1 |
| Brands | Phase 2+, business model only (Out of scope) |

## 4. Value

- For freshers: a known face and a known route before day one.
- For seniors: a place to help, with visible points.
- For evaluators: a working, convincing product with real data rules (requests, privacy, trip legs with sources).

## 5. Objectives for Phase 1 (Approved, spec §4)

- **G1.** A fresher can sign up, land in their batch, post on the batch wall, and connect with a batchmate through a message request.
- **G2.** A student can ask a question on the general or department wall, get a reply from another account, upvote it and accept it.
- **G3.** A student can enter a home location in a seeded area and see a door-to-department trip.
- **G4.** The full app navigation is visible, so the product looks complete even where a module says "coming soon".

Anti-goals (failure even if it works): repeated messages from someone never accepted; any student's photo, phone, email or home location visible to other students; an unverified route presented as fact; KU Connect presented as official.

## 6. MVP (Approved, spec §13)

Signup with voucher upload and demo accounts; My batch (wall and batchmates); message requests and 1-to-1 text chat; Discover; general, department and batch walls with upvotes, accepted replies and points; trip planner for 2 or 3 seeded areas; First things first (if time allows); admin (users, bans, reports, guide editor); coming-soon cards.

## 7. Out of scope (Approved)

See [`SCOPE.md`](SCOPE.md). Headline: no real verification, no group chat or images, no push notifications, no message reporting, no events/marketplace/deals, no native app, no whole-city transport.

## 8. Future (Phase 2+, Out of scope now)

Automated voucher verification, class/society representative roles, message reporting, notifications, interests, commute buddies, anonymous posting, whole-city transport data, campus map, brand deals with unique codes per verified student.

## 9. Key dates and constraints (Approved)

- Build window: 18 to 21 December 2026. Internal evaluation: 21 December 2026 (not the final evaluation).
- Team: 4 members. The trip planner has one owner who researches data first.
- Stack: Next.js (TypeScript, Tailwind CSS), Supabase (Postgres, Auth, Storage, Realtime), Prisma, Vercel. Free plans only.
- Supabase free projects pause after 1 week of inactivity: open the dashboard before any demo.

## 10. Where to go next

- Requirements: [`REQUIREMENTS.md`](REQUIREMENTS.md)
- Rules: [`BUSINESS_RULES.md`](BUSINESS_RULES.md)
- Screens: [`../design/SCREEN_INVENTORY.md`](../design/SCREEN_INVENTORY.md)
- Build order: [`../ROADMAP.md`](../ROADMAP.md)
