# Navigation map

> **Approved** structure from spec F12 and the approved screens. Routes are a **Recommendation** ([`../docs/ARCHITECTURE.md#4-routes-recommendation`](../docs/ARCHITECTURE.md)).

## Primary navigation (students)

| Position | Item | Phone (< 960 px) | Desktop (≥ 960 px) | Screen |
|---|---|---|---|---|
| 1 | Home | Bottom tab | Sidebar | S05 |
| 2 | My batch | Bottom tab | Sidebar | S06 (tab to S07) |
| 3 | Walls | Bottom tab | Sidebar | S10 (General, switch to department) |
| 4 | Trip | Bottom tab | Sidebar | S14 |
| 5 | More | Bottom tab | Sidebar "More" group lists items inline | S18 |
| Header | Messages icon with pending-request count | Top bar, right | Top bar, right | S11 |
| Header | Avatar initials | — | Top bar, right → Profile | S17 |

Desktop sidebar "More" group (approved screens): First things first, Profile, Events (Soon), Marketplace (Soon), Lost and found (Soon), Student deals (Soon); foot note "Not an official University of Karachi service." (GPA calculator and Mentorship appear on S18 More.)

Discover (S13) is **not** a tab. It is reached from More ("Discover students"), Messages ("Find people") and Home (approved screens).

## Admin navigation

Admin sidebar: Users (S20), Reports (S21), Guide pages (S22); "Signed in as Admin"; Log out. Admin login lands on S20.

## Visitor navigation

Public top bar (S01): wordmark, Plan a trip (S14), First things first (S15), Log in (S02), Sign up (S03). Visitor layout for S14/S15 is undesigned (Q-06c): use this public top bar and no tab bar.

## Flow map

```
S01 Landing ─┬─ Sign up ─> S03 ─(success)─> S06 My batch
             ├─ Log in ──> S02 ─┬─ student ─> S05 Home
             │                  ├─ admin ───> S20 Admin users
             │                  └─ forgot ──> S04 ─(email)─> S24 ─> S02
             ├─ Plan a trip ─> S14 (visitor) ─ Save ─> S03
             └─ First things first ─> S15 ─> S16

S05 Home ─┬─ Review requests ─> S11 (Requests) ─> S12 Chat
          ├─ Open wall ─> S06 ─┬─ post ─> S08 ─ edit ─> S09
          │                    ├─ New post ─> S09
          │                    └─ Batchmates ─> S07 ─ Message ─> S12
          ├─ trip card ─> S14
          └─ dept posts ─> S08
S10 Walls ─ General | Department ─> S08 / S09   (other department URL ─> S25)
S18 More ─> S15, S17, S13, S19 (Events, Marketplace, Lost and found, Student deals, GPA calculator, Mentorship)
S13 Discover ─ Message ─> request sheet ─> S12
Any page ─ Messages icon ─> S11
Unknown URL ─> S23 (404); server failure ─> S23 (500); offline ─> S23 offline banner/state
```

## Back behaviour (Recommendation)

- Phone detail pages (S08, S09, S12, S16, S19) show a back chevron to their parent list.
- Browser back always works (no client-only navigation state that breaks history).
- After creating a post, `router.replace` to the post so Back returns to the wall, not the form.
