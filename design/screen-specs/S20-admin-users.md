# S20 · Admin: users

| | |
|---|---|
| Screen ID | S20 (spec page P22) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Admin |
| Route | `/admin/users` (Recommendation) |
| Requirements | FR-035, FR-004 |
| Tasks | T-15 |
| Acceptance criteria | AC22, AC24 |

## Purpose
Find users, view details and voucher, ban/unban.

## Entry points and destinations
- **Entry:** Admin sidebar, admin login.
- **Destinations:** User detail panel; S21.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/AdminUsers.dc.html`](../prototypes/AdminUsers.dc.html)
- Prototype (phone): [`../prototypes/AdminUsers-phone.dc.html`](../prototypes/AdminUsers-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - User list: [`../screens/S20-admin-users/desktop--01-user-list.png`](../screens/S20-admin-users/desktop--01-user-list.png)
  - User detail: [`../screens/S20-admin-users/desktop--02-user-detail.png`](../screens/S20-admin-users/desktop--02-user-detail.png)
  - Ban confirm: [`../screens/S20-admin-users/desktop--03-ban-confirm.png`](../screens/S20-admin-users/desktop--03-ban-confirm.png)
  - Banned: [`../screens/S20-admin-users/desktop--04-banned.png`](../screens/S20-admin-users/desktop--04-banned.png)
- Phone references (390 px wide, 2×):
  - User list: [`../screens/S20-admin-users/phone--01-user-list.png`](../screens/S20-admin-users/phone--01-user-list.png)
  - User detail: [`../screens/S20-admin-users/phone--02-user-detail.png`](../screens/S20-admin-users/phone--02-user-detail.png)
  - Ban confirm: [`../screens/S20-admin-users/phone--03-ban-confirm.png`](../screens/S20-admin-users/phone--03-ban-confirm.png)
  - Banned: [`../screens/S20-admin-users/phone--04-banned.png`](../screens/S20-admin-users/phone--04-banned.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Admin shell (sidebar: Users, Reports, Guide pages; 'Signed in as Admin'; Log out). Search + status filter (as drawn in S20; the 'reported' filter and report count come from the design, not F11). Table: Name, Email, Department · batch, Joined, Status (Active / Banned / N reports). Count line '1,284 students · showing 5'. Detail panel: fields + voucher image + Ban/Unban.

## Components
DataTable, SearchInput, FilterSelect, Identity, Button (danger), Dialog. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/admin/users`, `GET /api/admin/users/{id}` (signed voucher URL). Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Search, status filter.

## Actions and interactions
Open user; Ban (confirm); Unban. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Admin sees email and voucher, never home location. Only admin can open (AC24). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
User list · User detail · Ban confirm · Banned.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Admin API, Storage signed URL.

## Edge cases
PDF voucher: show a link/embedded viewer instead of an image (Recommendation). Phone: table becomes stacked cards.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Banned user cannot log in and content shows 'Removed user' (AC22).
- [ ] Spec AC: AC22, AC24.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
