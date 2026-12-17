# S17 · Profile and settings

| | |
|---|---|
| Screen ID | S17 (spec page P19) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/profile` (Recommendation) |
| Requirements | FR-034 |
| Tasks | T-14 |
| Acceptance criteria | — |

## Purpose
Manage own account: name, one-time program change, points, saved home, blocked people, log out, delete.

## Entry points and destinations
- **Entry:** More, header avatar.
- **Destinations:** S02 after logout/delete.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Profile.dc.html`](../prototypes/Profile.dc.html)
- Prototype (phone): [`../prototypes/Profile-phone.dc.html`](../prototypes/Profile-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S17-profile/desktop--01-default.png`](../screens/S17-profile/desktop--01-default.png)
  - Editing name: [`../screens/S17-profile/desktop--02-editing-name.png`](../screens/S17-profile/desktop--02-editing-name.png)
  - Change program: [`../screens/S17-profile/desktop--03-change-program.png`](../screens/S17-profile/desktop--03-change-program.png)
  - Delete account: [`../screens/S17-profile/desktop--04-delete-account.png`](../screens/S17-profile/desktop--04-delete-account.png)
  - Program locked: [`../screens/S17-profile/desktop--05-program-locked.png`](../screens/S17-profile/desktop--05-program-locked.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S17-profile/phone--01-default.png`](../screens/S17-profile/phone--01-default.png)
  - Editing name: [`../screens/S17-profile/phone--02-editing-name.png`](../screens/S17-profile/phone--02-editing-name.png)
  - Change program: [`../screens/S17-profile/phone--03-change-program.png`](../screens/S17-profile/phone--03-change-program.png)
  - Delete account: [`../screens/S17-profile/phone--04-delete-account.png`](../screens/S17-profile/phone--04-delete-account.png)
  - Program locked: [`../screens/S17-profile/phone--05-program-locked.png`](../screens/S17-profile/phone--05-program-locked.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Identity header ('Computer Science · BSCS 2027 · joined 3 Dec 2026'), points. Account section (Name + Edit, 'Email (only you see this)', Password + Change). Your program (one-time change). Saved home (edit/remove). Blocked people (Unblock). Log out. Delete account (danger).

## Components
Identity, Field, Button (danger), Dialog, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/me`, `GET /api/trip/saved`, `GET /api/blocks`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Name (required). Program change: department, program, intake.

## Actions and interactions
Save name; Change once (confirm); edit/remove saved home; Unblock; Log out; Delete account (confirm). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-002 one change ('You've used your one change.'); old posts stay on old walls. BR-023 delete keeps content as 'Removed user'. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Default · Editing name · Change program · Delete account · Program locked.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Account, trip, blocks APIs.

## Edge cases
'Password · Change' flow is not specified in spec: Recommendation reuse Supabase reset email.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Second program change refused with explanation.
- [ ] Spec AC: —.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
