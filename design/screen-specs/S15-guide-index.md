# S15 · First things first: index

| | |
|---|---|
| Screen ID | S15 (spec page P17) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | All |
| Route | `/guide` (Recommendation) |
| Requirements | FR-032 |
| Tasks | T-17 |
| Acceptance criteria | AC25 |

## Purpose
List of senior-written guide pages.

## Entry points and destinations
- **Entry:** More, Home teaser, Landing.
- **Destinations:** S16.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Guide.dc.html`](../prototypes/Guide.dc.html)
- Prototype (phone): [`../prototypes/Guide-phone.dc.html`](../prototypes/Guide-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Guide pages: [`../screens/S15-guide-index/desktop--01-guide-pages.png`](../screens/S15-guide-index/desktop--01-guide-pages.png)
  - Loading: [`../screens/S15-guide-index/desktop--02-loading.png`](../screens/S15-guide-index/desktop--02-loading.png)
- Phone references (390 px wide, 2×):
  - Guide pages: [`../screens/S15-guide-index/phone--01-guide-pages.png`](../screens/S15-guide-index/phone--01-guide-pages.png)
  - Loading: [`../screens/S15-guide-index/phone--02-loading.png`](../screens/S15-guide-index/phone--02-loading.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Label 'Written by seniors', title, line 'Everything nobody tells you before day one. Free to read, no account needed.' Cards grouped by section label (Getting around, Food, Day one) with title + one-line summary.

## Components
Card, label, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/guide`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Open page. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Read-only for everyone. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Guide pages · Loading.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Guide API.

## Edge cases
Built last if time allows; if not built, More links to the coming-soon page instead (Recommendation, keeps AC25).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Lists pages in admin-defined order.
- [ ] Spec AC: AC25.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
