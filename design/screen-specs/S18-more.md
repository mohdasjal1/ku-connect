# S18 · More

| | |
|---|---|
| Screen ID | S18 (spec page P20) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/more` (Recommendation) |
| Requirements | FR-038 |
| Tasks | T-04 |
| Acceptance criteria | AC25 |

## Purpose
Secondary destinations and coming-soon modules.

## Entry points and destinations
- **Entry:** More tab.
- **Destinations:** S15, S17, S13, S19.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/More.dc.html`](../prototypes/More.dc.html)
- Prototype (phone): [`../prototypes/More-phone.dc.html`](../prototypes/More-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S18-more/desktop--01-default.png`](../screens/S18-more/desktop--01-default.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S18-more/phone--01-default.png`](../screens/S18-more/phone--01-default.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Links: First things first, Profile and settings, Discover students. 'Coming soon' list: Events, Marketplace, Lost and found, Student deals, GPA calculator, Mentorship, each with 'Soon' and one line.

## Components
Card rows, ComingSoonCard, `kc-soon`. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Static. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Open item. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Unbuilt modules open S19, never an error (AC25). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Default.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
None.

## Edge cases
—

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Every item opens a page.
- [ ] Spec AC: AC25.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
