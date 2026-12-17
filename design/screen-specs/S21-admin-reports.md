# S21 · Admin: reports

| | |
|---|---|
| Screen ID | S21 (spec page P23) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Admin |
| Route | `/admin/reports` (Recommendation) |
| Requirements | FR-036 |
| Tasks | T-16 |
| Acceptance criteria | AC23, AC24 |

## Purpose
Act on reported posts and replies.

## Entry points and destinations
- **Entry:** Admin sidebar.
- **Destinations:** S20 ('View author'), S08.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/AdminReports.dc.html`](../prototypes/AdminReports.dc.html)
- Prototype (phone): [`../prototypes/AdminReports-phone.dc.html`](../prototypes/AdminReports-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Queue: [`../screens/S21-admin-reports/desktop--01-queue.png`](../screens/S21-admin-reports/desktop--01-queue.png)
  - Removed: [`../screens/S21-admin-reports/desktop--02-removed.png`](../screens/S21-admin-reports/desktop--02-removed.png)
  - Empty queue: [`../screens/S21-admin-reports/desktop--03-empty-queue.png`](../screens/S21-admin-reports/desktop--03-empty-queue.png)
- Phone references (390 px wide, 2×):
  - Queue: [`../screens/S21-admin-reports/phone--01-queue.png`](../screens/S21-admin-reports/phone--01-queue.png)
  - Removed: [`../screens/S21-admin-reports/phone--02-removed.png`](../screens/S21-admin-reports/phone--02-removed.png)
  - Empty queue: [`../screens/S21-admin-reports/phone--03-empty-queue.png`](../screens/S21-admin-reports/phone--03-empty-queue.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Tabs Open · N | Resolved. Cards: type (Reply/Post), wall + age, 'N reports', author Identity, content excerpt, actions Remove content / Dismiss / View author.

## Components
Tabs, Card, Identity, Button (danger), StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/admin/reports`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Remove content (disappears for everyone); Dismiss; View author. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-014. The prototype line 'Reasons given: …' has no backing data in the spec — hide it (Q-01). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Queue · Removed · Empty queue ('No reports waiting').

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Admin API.

## Edge cases
Content already deleted by author → auto-resolve (Recommendation).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Removed content disappears for everyone (AC23).
- [ ] Spec AC: AC23, AC24.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
