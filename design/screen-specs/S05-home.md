# S05 · Home

| | |
|---|---|
| Screen ID | S05 (spec page P5) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/home` (Recommendation) |
| Requirements | FR-033 |
| Tasks | T-13 |
| Acceptance criteria | AC25, AC26 |

## Purpose
Daily starting point: batch activity, pending requests, saved trip, department activity.

## Entry points and destinations
- **Entry:** After login, Home tab.
- **Destinations:** S11 Requests ('Review'), S06 ('Open wall'), S08 (post rows), S14 ('Change' trip), S15, S10.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Home.dc.html`](../prototypes/Home.dc.html)
- Prototype (phone): [`../prototypes/Home-phone.dc.html`](../prototypes/Home-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S05-home/desktop--01-default.png`](../screens/S05-home/desktop--01-default.png)
  - New account (empty): [`../screens/S05-home/desktop--02-new-account-empty.png`](../screens/S05-home/desktop--02-new-account-empty.png)
  - Loading: [`../screens/S05-home/desktop--03-loading.png`](../screens/S05-home/desktop--03-loading.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S05-home/phone--01-default.png`](../screens/S05-home/phone--01-default.png)
  - New account (empty): [`../screens/S05-home/phone--02-new-account-empty.png`](../screens/S05-home/phone--02-new-account-empty.png)
  - Loading: [`../screens/S05-home/phone--03-loading.png`](../screens/S05-home/phone--03-loading.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Greeting ('Good evening, Hira') + countdown line; requests card ('2 message requests … Review'); My batch preview (batch stamp, 3 recent posts); First things first teaser; 'My trip to KU' card (saved trip summary or prompt); department wall recent posts. Desktop: two columns; phone: one column.

## Components
StateBlock, PostCard (compact rows), BatchStamp, TripOptionCard (compact), Identity, `kc-count`. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/me`, batch posts (limit 3), `GET /api/conversations/unread-count`, `GET /api/trip/saved` (+ plan), department posts (limit 3). Countdown date from config (Q-05). Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Review → S11 Requests. Open wall → S06. Post row → S08. Change → S14. Prompt 'Plan my trip' → S14. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Saved home never shown to anyone else (BR-018). Recommendation: hide the requests card when the count is 0 (not drawn). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Default · New account (empty: first-post prompt, no trip prompt) · Loading (skeletons).

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Walls, messaging, trip APIs.

## Edge cases
No start date configured → hide countdown sentence (Q-05).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Shows new batch posts, pending request count, saved trip or prompt, and department posts (F9).
- [ ] Spec AC: AC25, AC26.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
