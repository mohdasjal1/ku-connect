# KU Connect: Product Design Specification

| | |
|---|---|
| Version | 1.0 (approved by the team, 18 December 2026) |
| Date | 17 December 2026 |
| Owner | Asjal Amir and team (4 members), UBIT, University of Karachi |
| Status | Single source of truth for Phase 1 and the UI/UX design phase |
| Supersedes | "KU Connect: FYP-II build spec" and "KU Connect: Phase 1 design" docs |

---

## 1. Vision

**"Meet your batch before day one."**

KU Connect is a verified, KU-only web app (mobile-first, later a mobile app) that helps a new University of Karachi student:

1. find and connect with their batchmates before their first day,
2. ask questions and get answers from seniors and other students,
3. work out exactly how to get from home to their department, by KU point, public bus and chingchi.

KU Connect's job ends where WhatsApp starts. It introduces students before day one; afterwards they may move to WhatsApp, and that is fine.

## 2. Problem statement

- Freshers arrive at KU knowing nobody. Batch WhatsApp groups usually form only after day one, through whoever happens to be in class.
- KU has 41,000+ students in 53 departments on a 1,279-acre campus, with only about 33 point buses. Many students commute by public bus (for example W-11, D-7) or chingchi.
- Most commuters arrive at Silver Jubilee Gate. Some departments are a 15 to 20 minute walk from there. A new student does not know which point, bus or chingchi to take, or how to walk from the gate to their department.
- Campus information (which canteen, which office, how things work) lives in scattered WhatsApp groups and word of mouth, and is hard to trust.

## 3. Target users

| User | Need | Phase 1 priority |
|---|---|---|
| Fresher (newly admitted, before orientation) | Meet batchmates, learn the route to campus, ask basic questions | Primary |
| Junior and senior students | Answer questions, connect across departments | Secondary (supply answers) |
| Commuting students | Door-to-department route | Primary (via trip planner) |
| Admin (one team member) | Keep the platform safe, edit guide content | Required |
| FYP evaluators | See a working, convincing product on 21 December | Audience for Phase 1 |
| Brands (later) | Reach verified KU students through discount codes | Phase 2+, business model only |

## 4. Goals, non-goals, anti-goals

### Goals for Phase 1 (internal evaluation, 21 December 2026)
- G1. A fresher can sign up, land in their batch, post on the batch wall, and connect with a batchmate through a message request.
- G2. A student can ask a question on the general or department wall, get a reply from another account, upvote it and accept it.
- G3. A student can enter a home location in a seeded area and see a door-to-department trip: chingchi or walk, public bus, KU point, and the walk from the gate.
- G4. The full app navigation is visible, so the product looks complete even where a module says "coming soon".

### Non-goals for Phase 1
- Real or automated student verification.
- Whole-city transport coverage (only 2 or 3 seeded areas).
- Group chat, images in messages, typing indicators, read receipts, push notifications.
- Reporting private messages.
- Events, marketplace, lost and found, brand deals, GPA calculator, mentorship.
- A native mobile app.

### Anti-goals (failure even if it "works")
- A student receives repeated messages from someone they never accepted.
- Any student's photo, phone number, email or home location is visible to other students.
- The trip planner presents an unverified route as fact.
- KU Connect presents itself as an official University of Karachi product.

## 5. Constraints

- **Time:** Phase 1 build runs 18 to 21 December 2026 (4 days). The 21st is an internal evaluation, not the final one.
- **Team:** 4 members. The trip planner is owned by one member, who researches and collects data before building.
- **Stack (decided):** Next.js (TypeScript, Tailwind CSS), Supabase (Postgres, Auth, Storage, Realtime), Prisma, hosted on Vercel. Free plans only.
- **Hosting caveat:** Supabase free projects pause after 1 week of inactivity. Open the dashboard before any demo.
- **Data:** there is no KU API. Point routes come from the June 2025 public list (9 routes). Public bus data comes from the DAR Lab Karachi bus network dataset (CC BY 4.0, October 2024) or local collection. Chingchi hops and First things first content are written by the team.
- **Platform:** mobile-first responsive web, built so a mobile app can later use the same backend.

## 6. Architecture approach (decided: Hybrid C)

| Approach | Summary | Why not / why |
|---|---|---|
| A. Browser talks to Supabase directly | Rules live in database policies | Rejected: one wrong policy silently leaks data |
| B. Own API for everything | Rules in TypeScript API routes | Rejected: live messages need extra work |
| **C. Hybrid (chosen)** | Supabase Auth for login, Supabase Realtime for live messages, all writes and almost all reads through Next.js API routes | Live chat without building it, and every business rule in one readable place |

Rules of the architecture:
- Login: Supabase Auth, email and password. The app's User table uses the Supabase Auth user id as its primary key.
- All writes go through Next.js API routes, which enforce the rules in this document. Database policies deny direct browser writes to every table.
- All reads go through API routes, except the Message table: the browser may read message rows only for conversations it belongs to, so Supabase Realtime can deliver new messages live.
- Fee voucher images go in a private Supabase Storage bucket, readable only by the admin.
- The trip planner runs in an API route. Its graph is built from the transport tables and cached.

## 7. Roles and permissions

### 7.1 Roles

| Role | Who | How they get it |
|---|---|---|
| Visitor | Anyone not signed in | Default |
| Student | Anyone who completes signup | Immediately on signup (no approval in Phase 1) |
| Admin | One team member | Set in the database |

### 7.2 Permission matrix

| Action | Visitor | Student | Admin |
|---|---|---|---|
| View landing page | Yes | Yes | Yes |
| Use trip planner | Yes (picks a department) | Yes (defaults to own department) | Yes |
| Read First things first | Yes | Yes | Yes |
| See any student's name, department, batch | No | Yes | Yes |
| Read/post/reply/upvote on own batch wall | No | Yes | Yes (read all) |
| Read/post/reply/upvote on own department wall | No | Yes | Yes (read all) |
| Read/post/reply/upvote on other departments' walls | No | No | Read only |
| Read/post/reply/upvote on general wall | No | Yes | Yes |
| Send message requests, chat after acceptance | No | Yes | Yes |
| Block a user | No | Yes | Yes |
| Report a post or reply | No | Yes | n/a |
| Read private messages of others | No | No | No |
| See a student's email, fee voucher, home location | No | Own only | Yes (not home location) |
| Ban / unban users | No | No | Yes |
| Remove reported posts and replies | No | Own content only (delete) | Yes |
| Edit First things first | No | No | Yes |

### 7.3 Visibility rule (applies everywhere)
Other students see only a student's **name, department and batch** (batch = program plus intake year, for example "BSCS 2027"). No photo, bio, email, phone or home location is shown to any other student, anywhere in the app.

## 8. Feature scope (Phase 1)

### F1. Landing page
- Hero line "Meet your batch before day one", short sections for the three headline features (batchmates, walls, trip planner), and "Sign up" / "Log in".
- A visible note: "KU Connect is a student project and is not an official University of Karachi service."
- Visitors can open the trip planner and First things first from here.

### F2. Signup and login
- Signup steps:
  1. Name, email, password.
  2. Faculty, department, program, intake year (dropdowns from seeded data).
  3. Upload a photo of the KU admission fee voucher (image or PDF, up to 5 MB).
- The account is active immediately. The student lands on My batch.
- The voucher is stored privately for future verification work. It is not checked in Phase 1.
- Login: email and password. "Forgot password" uses Supabase's built-in reset email.
- **Demo accounts:** the login page lists seeded accounts across several departments and batches with one-click sign-in, for the evaluators.

### F3. My batch
- A batch is one program plus one intake year. A student belongs to exactly one batch.
- **Batch wall:** batchmates can post (text), reply, reply to a reply (two levels), and upvote. Newest first by default.
- **Batchmates list:** every member's name, department and batch, with a "Message" button.
- **Empty state:** when nobody has posted, the wall prompts the student to write the first post, for example "Who's joining? Say hi."
- Header shows the batch name and the member count.

### F4. Message requests and messages
Works like Instagram message requests, for any two students (batchmates or other departments).
1. A student opens another student's name and writes one text message. It is sent as a **request**.
2. The receiver sees it in a **Requests** tab with the sender's name, department and batch. They can **Accept**, **Decline** or **Block**.
3. Until it is accepted, the sender cannot send a second message, and the receiver cannot reply without accepting.
4. After acceptance, both can send text messages freely. New messages appear live in an open chat (Supabase Realtime).
5. **Declined:** the sender is not told. They cannot send another request to that person for 7 days.
6. **Blocked:** neither can message or request the other. Each disappears from the other's people lists and search.
- The inbox has two tabs: **Chats** (accepted) and **Requests** (incoming, pending).
- Text only. No images, no group chat, no read receipts.

### F5. Discover
- Search all students by name, with filters for department and batch.
- Results show name, department and batch, with a "Message" button that starts a request.
- Blocked users never appear.

### F6. Walls (Q&A)
Three walls share one post-and-reply system and differ only in who can see and use them.

| Wall | Who can read and write |
|---|---|
| General wall | Every student |
| Department wall | Only students of that department |
| Batch wall (F3) | Only students of that batch |

- A post has a required title, a body, up to 3 optional tags, and an optional "This is a question" flag.
- Students can reply, reply to a reply (two levels), and upvote posts and replies (one vote each, not their own; a second tap removes the vote).
- On a question, the asker can mark one reply as **accepted**, and can change it later.
- **Points:** +10 to the author of an accepted reply, +2 per upvote received on posts or replies. Points show next to the name on walls only.
- Sort by **Newest** or **Most upvoted**. Search by title and tag within the wall.
- Every post and reply shows the author's name, department and batch.
- Authors can edit or delete their own posts and replies.
- Students can report a post or reply (once per item).

### F7. Trip planner
- **Input:** home location (type an area name or drop a pin on the map) and destination department (defaults to the student's own; visitors pick from a list). Direction: "Home to KU" or "KU to home".
- **Output:** up to 3 options, ranked by estimated total time, then fewest changes. Each option lists every leg:
  1. Walk or chingchi from home to a bus or point stop (if needed).
  2. Public bus with route number, for example W-11 (if needed).
  3. KU point with route number, pickup window and fare.
  4. Walk from the arrival gate to the department, with minutes.
- Each option shows total estimated time, total estimated fare and a map of the path.
- Each leg shows its **source** and **last checked** date. Data from 2024 or earlier carries a "may have changed" label.
- The student can **save** their home location and trip. The saved home is private.
- **How it works:** every stop (point, bus, chingchi point, KU gate, department) is a node in one graph. Riding between consecutive stops and walking under 500 m are edges weighted in minutes; changing vehicle adds a penalty. A shortest-path search (Dijkstra) finds the best options.
- **Coverage:** 2 or 3 seeded areas in Phase 1. Outside them, the planner says "We don't cover this area yet" and still shows the gate-to-department walk.
- **Point data (seed):** 9 morning routes ending at Silver Jubilee Gate via NIPA (June 2025 public list). Morning pickup 7:15 to 7:45 AM, campus arrival before 8:30 AM, return from 1:30 PM, Monday to Friday. Fares shown as "to be confirmed" (reported PKR 10 to 20).

### F8. First things first (built last, if time allows)
- Team-written guide pages for freshers: how to walk from Silver Jubilee Gate and Maskan Gate to each seeded department, the best-known canteens and what to eat there, and other day-one basics.
- Read-only for everyone. Only the admin can create and edit pages.

### F9. Home
- New posts on the student's batch wall.
- Pending message requests count.
- Saved trip (or a prompt to set up the trip planner).
- Recent posts on the student's department wall.

### F10. Profile and settings
- Student sees and edits their own name. Department, program and intake can be changed **once**.
- Shows own points total.
- Saved home location (edit or remove).
- Blocked users list (unblock).
- Log out. Delete account.

### F11. Admin panel
- **Users:** search, view (name, email, department, batch, signup date, voucher image), ban, unban.
- **Reports queue:** each reported post or reply with its report count; actions "Remove content" or "Dismiss".
- **First things first editor:** create, edit, delete guide pages.

### F12. Navigation and "coming soon"
- Phone: bottom tab bar **Home, My batch, Walls, Trip, More**. Desktop: same items in a left sidebar.
- **Walls** opens the general wall, with a switch to the department wall.
- **Messages** is reachable from a header icon on every page, with a badge for pending requests.
- **More** lists First things first, Profile, and "coming soon" cards for Events, Marketplace, Lost and found, Student deals, GPA calculator and Mentorship.

## 9. Business rules

| # | Rule |
|---|---|
| BR1 | Signup activates the account immediately. No admin approval in Phase 1. |
| BR2 | A student belongs to exactly one batch and one department. They may change them once. Old posts stay on the old walls. |
| BR3 | Other students see only name, department and batch. |
| BR4 | A conversation starts as a request with exactly one message. No further messages until the receiver accepts. |
| BR5 | If two students request each other, the second request accepts the first and the chat opens for both. |
| BR6 | A declined sender may not request the same person again for 7 days and is not told about the decline. |
| BR7 | A block stops messages and requests both ways and hides each from the other's people lists and search. Wall content stays visible. Messaging a blocker fails silently. |
| BR8 | A student may send at most 20 new message requests per day. |
| BR9 | Department walls are visible only to that department's students (and the admin). |
| BR10 | One upvote per student per post or reply, not on their own content. |
| BR11 | Only the asker can accept a reply, and only on a post flagged as a question. |
| BR12 | A question with an accepted reply cannot be deleted, only edited. |
| BR13 | Deleting a post deletes its replies. |
| BR14 | A student can report a post or reply once. Reported content stays visible until the admin removes it. |
| BR15 | A banned student cannot log in. Their content remains, shown as "Removed user". |
| BR16 | Text limits: posts 2,000 characters; replies and messages 1,000 characters; titles 150 characters. |
| BR17 | Every transport leg shows its source and last checked date. Data from 2024 or earlier shows "may have changed". |
| BR18 | The exact home location is never shown to any other student. |

## 10. User journeys

### J1. Fresher meets their batch (headline)
1. Opens the landing page and taps "Sign up".
2. Enters name, email, password; picks UBIT, BSCS, 2027; uploads the fee voucher.
3. Lands on My batch: "BSCS 2027, 12 members". The wall is empty, so they post "Who's joining? Say hi."
4. Another fresher replies. The first fresher taps their name and sends a message request: "Hey, which area are you from?"
5. The second fresher accepts from Requests. They chat live.

### J2. Connect across departments
1. Student opens Discover, filters by "Pharmacy".
2. Taps a name, sends a request with one message.
3. Receiver accepts or declines. On decline, nothing changes for the sender.

### J3. Ask a question
1. Student opens Walls, switches to the department wall, taps "New post", flags it as a question: "Which office handles ID cards?"
2. A senior from the same department replies. Others upvote.
3. The asker accepts the reply. The senior gains 10 points plus 2 per upvote.
4. A general question ("Best canteen near UBIT?") goes on the general wall, where anyone can reply.

### J4. Plan the trip home
1. Student opens Trip, drops a pin at home in a seeded area. Destination is their department.
2. The planner shows options, for example: walk 6 min to the stop, W-11 to NIPA, Point 6 to Silver Jubilee Gate, walk 18 min to UBIT.
3. Student saves the trip. It appears on Home.
4. Student switches to "KU to home" for the return.

### J5. Visitor checks the route before signing up
1. Visitor opens Trip from the landing page, picks a department, drops a pin.
2. Sees the options. Saving requires signup.

### J6. Admin handles a report
1. A student reports an abusive reply.
2. Admin opens the Reports queue, reads the reply, taps "Remove content".
3. If the author keeps abusing, admin bans them from Users.

### J7. Student blocks someone
1. Student receives an unwanted request and taps "Block".
2. The sender can no longer message them and no longer sees them in lists.

## 11. Page inventory

| # | Page | Who | Key contents |
|---|---|---|---|
| P1 | Landing | All | Hero, three headline features, not-official note, sign up / log in, links to Trip and First things first |
| P2 | Sign up (3 steps) | Visitor | Account, faculty/department/program/intake, voucher upload |
| P3 | Log in | Visitor | Email, password, forgot password, demo accounts |
| P4 | Forgot password | Visitor | Email for reset link |
| P5 | Home | Student | Batch wall preview, requests count, saved trip, department wall preview |
| P6 | My batch: wall | Student | Batch header, posts, new post |
| P7 | My batch: batchmates | Student | Member list, Message buttons |
| P8 | Post detail | Student | Post, replies (two levels), upvotes, accept, report |
| P9 | New / edit post | Student | Title, body, tags, question flag, wall selector |
| P10 | Walls: general | Student | Posts, sort, search, new post |
| P11 | Walls: department | Student | Same as general, own department only |
| P12 | Discover | Student | Search, department and batch filters, results |
| P13 | Messages: chats | Student | Accepted conversations |
| P14 | Messages: requests | Student | Incoming requests, accept / decline / block |
| P15 | Chat | Student | Message thread, live updates, block |
| P16 | Trip planner | All | Home input (area or pin), destination, direction, options with legs, map, save |
| P17 | First things first: index | All | Guide page list |
| P18 | First things first: page | All | Guide content |
| P19 | Profile and settings | Student | Name, batch change (once), points, saved home, blocked users, log out, delete account |
| P20 | More | Student | Links and coming-soon cards |
| P21 | Coming soon (shared) | Student | Feature name and short description |
| P22 | Admin: users | Admin | Search, details, voucher, ban/unban |
| P23 | Admin: reports | Admin | Reported items, remove / dismiss |
| P24 | Admin: First things first | Admin | Create, edit, delete pages |
| P25 | Not found / error | All | Friendly message, link home |

## 12. Edge cases

| Situation | Expected behavior |
|---|---|
| Fresher is the first in their batch | Empty-state prompt to write the first post; batchmates list shows only them |
| Student picked the wrong batch | Can change once in Profile; second attempt is blocked with an explanation |
| Two students with the same name | Department and batch shown beside the name everywhere |
| Request sent to someone who blocked the sender | Appears sent to the sender; never delivered |
| Both students request each other | Treated as accepted; chat opens for both |
| Sender tries a second message before acceptance | Input disabled with "Waiting for them to accept" |
| Re-request within 7 days of a decline | Message button disabled with "You can't message this person right now" |
| 21st request in one day | Blocked with "Daily request limit reached" |
| Upvote own post | Upvote button not shown on own content |
| Asker deletes question with accepted reply | Delete disabled; edit allowed |
| Reported content | Stays visible until admin acts |
| Banned user's old posts | Remain, author shown as "Removed user" |
| Deleted account | Same as banned: content stays as "Removed user"; conversations closed |
| Home outside seeded areas | "We don't cover this area yet", plus gate-to-department walk |
| Department without walking data | Trip ends at the gate with "Walking directions coming soon" |
| Area name not recognized | Ask the student to drop a pin instead |
| Voucher upload too large or wrong type | Clear error; accepted types: JPG, PNG, PDF up to 5 MB |
| Lost connection in chat | Message shows "Not sent, tap to retry" |
| Supabase project paused | Team opens the dashboard before demos (operational note) |

## 13. MVP boundaries

| Phase 1 (by 21 December 2026) | Phase 2 (after 21 December) |
|---|---|
| Signup with voucher upload, instant access, demo accounts | Automated verification from the fee voucher |
| My batch: wall and batchmates list | Class and society representative roles, pinned notices |
| Message requests and 1-to-1 text chat | Reporting messages, images, notifications, read receipts |
| Discover by name, department, batch | Interests, commute buddies |
| General, department and batch walls with upvotes, accepted replies, points | Anonymous posting |
| Trip planner for 2 or 3 seeded areas, door to department | Whole-city data, campus shuttle leg, student corrections, route browser |
| First things first (if time allows) | Campus map, canteen menus |
| Admin: users, bans, reports, guide editor | Transport data editor, statistics dashboard, brand and deals management |
| Coming-soon cards | Events, marketplace, lost and found, brand deals, GPA, mentorship |

**Business model (Phase 2+, not built in Phase 1):** verified student reach for brands. Partner brands offer discounts; each verified student gets a unique code per deal; the admin tracks codes issued and redeemed by department and batch. Sample brands are fictional until real partners agree. Core features stay free for students.

## 14. Acceptance criteria (Phase 1)

### Signup and login
- AC1. A visitor can complete signup in 3 steps and lands on My batch with no approval step.
- AC2. Signup rejects a duplicate email and a voucher file over 5 MB or of the wrong type.
- AC3. Each demo account on the login page signs in with one click.

### My batch and walls
- AC4. A student sees only their own batch wall and their own department wall; opening another department's wall URL shows "You don't have access".
- AC5. A post appears on the wall immediately for its author and on refresh for others.
- AC6. A student can reply to a post and to a reply; there is no third level.
- AC7. A student can upvote another student's post or reply once; tapping again removes it; own content has no upvote button.
- AC8. The asker can accept exactly one reply on a question; the author gains 10 points; each upvote received adds 2 points.
- AC9. Search on a wall returns posts whose title or tags match.

### Messaging
- AC10. A first message creates a request; the sender cannot send a second until it is accepted.
- AC11. The receiver sees the request with name, department and batch, and can accept, decline or block.
- AC12. After acceptance, a message sent by one student appears in the other's open chat within 3 seconds without refresh.
- AC13. After a decline, the sender cannot request the same student for 7 days.
- AC14. After a block, neither student sees the other in Discover, batchmates or requests.
- AC15. The 21st request in a day is refused.

### Privacy
- AC16. No page or API response available to a student contains another student's email, voucher or home location.
- AC17. The browser cannot write to any table directly; it can read Message rows only for its own conversations.

### Trip planner
- AC18. For a pin in a seeded area, the planner returns 1 to 3 options, each with every leg, total time, total fare and a map.
- AC19. Every leg shows source and last checked date; 2024-or-older data shows "may have changed".
- AC20. For a pin outside seeded areas, the planner shows "We don't cover this area yet" and the gate-to-department walk.
- AC21. A visitor can use the planner; saving requires signup.

### Admin
- AC22. The admin can ban a user, who then cannot log in, and whose content shows "Removed user".
- AC23. The admin can remove a reported post or reply, which then disappears for everyone.
- AC24. Only the admin account can open admin pages.

### Navigation
- AC25. All tabs and More items open a page; unbuilt modules show the coming-soon page, never an error.
- AC26. Every page is usable at 360 px wide (phone) and at desktop width.

## 15. Data model (summary)

| Area | Tables (key fields) |
|---|---|
| People | User (id = Supabase Auth id, name, email, role, batch_id, points, banned, batch_changed), VoucherUpload (user, file path) |
| Structure | Faculty, Department, Program, Batch (program, intake year) |
| Walls | Post (scope: batch, department or general; scope id; author; title; body; tags; is_question; accepted_reply_id), Reply (post, parent reply, author, body), Vote (user, post or reply) |
| Messaging | Conversation (user A, user B, requester, status: requested, accepted, declined; declined_at), Message (conversation, sender, body, sent_at), Block (blocker, blocked), RequestLog (for the daily limit) |
| Safety | Report (reporter, post or reply), ModerationAction (admin, action, target) |
| Trip | Stop (name, lat, lng, type), Route (number, mode, operator, source, last_checked, fare), RouteStop (route, stop, order, minutes from previous), Walk (from, to, minutes), Area (name, aliases, centre), SavedHome (user, lat, lng, private) |
| Content | GuidePage (title, body, order) |

## 16. Decisions log

| Decision | Made by |
|---|---|
| Positioning: "Meet your batch before day one"; batchmates are the main feature | Team |
| Website first, mobile-first layout; native app later | Team |
| Stack: Next.js, Supabase, Prisma, Vercel | Claude, accepted by team |
| Architecture: Hybrid C | Team |
| Phase 1 features: signup, My batch, messaging, Discover, walls, trip planner, First things first, admin | Team |
| Verification: fee voucher upload; no admin approval for the 21st; automation decided later | Team |
| Messaging: Instagram-style requests | Team |
| Visibility: name, department and batch only, for everyone | Team |
| Walls: general (all), department (department only), batch (batch only) | Team |
| First things first: team-written, admin-edited | Team |
| Reporting messages: Phase 2 | Team |
| Trip planner: one owner, research first, 2 or 3 seeded areas, ends at the department | Team |
| Brands: fictional for now; business model shown later | Team |
| 7-day decline wait, two reply levels, points values, text limits, 20 requests/day, batch change once, walking-only gate leg, blocks don't hide wall content, 5 MB voucher limit, upvotes on the batch wall too, accepted reply can be changed, 3-second live-message target, delete account keeps content as "Removed user" | Claude (open to change) |

## 17. Open items

- [ ] How fee voucher verification is automated (after 21 December).
- [ ] Which 2 or 3 areas the trip planner covers, and their bus and chingchi data (trip planner owner).
- [ ] Check that W-11, D-7 and other buses near the seeded areas are in the DAR Lab dataset.
- [ ] Walking times from Silver Jubilee Gate and Maskan Gate to each seeded department.
- [ ] Which departments and batches are seeded for the demo.
- [ ] Assign members to features.

## 18. Sources

- KU Connect: Product, Business and Go-to-Market Research Report (team document).
- Karachi University Point Bus Guide, public information checked 13 December 2026 (team document).
- DAR Lab Pakistan, Karachi bus network dataset (CC BY 4.0, October 2024): https://darlab-pakistan.github.io/karachi-bus-network
- Supabase pricing: https://supabase.com/pricing
