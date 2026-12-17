# S10 · Walls (general and department)

| | |
|---|---|
| Screen ID | S10 (spec page P10, P11) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student; Admin read-all |
| Route | `/walls, /walls/department` (Recommendation) |
| Requirements | FR-019, FR-024 |
| Tasks | T-06 (API T-05) |
| Acceptance criteria | AC4, AC9 |

## Purpose
Ask and answer across KU (general) or within the department.

## Entry points and destinations
- **Entry:** Walls tab.
- **Destinations:** S08, S09.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Walls.dc.html`](../prototypes/Walls.dc.html)
- Prototype (phone): [`../prototypes/Walls-phone.dc.html`](../prototypes/Walls-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - General wall: [`../screens/S10-walls/desktop--01-general-wall.png`](../screens/S10-walls/desktop--01-general-wall.png)
  - Department wall: [`../screens/S10-walls/desktop--02-department-wall.png`](../screens/S10-walls/desktop--02-department-wall.png)
  - No search results: [`../screens/S10-walls/desktop--03-no-search-results.png`](../screens/S10-walls/desktop--03-no-search-results.png)
  - Loading: [`../screens/S10-walls/desktop--04-loading.png`](../screens/S10-walls/desktop--04-loading.png)
  - Error: [`../screens/S10-walls/desktop--05-error.png`](../screens/S10-walls/desktop--05-error.png)
- Phone references (390 px wide, 2×):
  - General wall: [`../screens/S10-walls/phone--01-general-wall.png`](../screens/S10-walls/phone--01-general-wall.png)
  - Department wall: [`../screens/S10-walls/phone--02-department-wall.png`](../screens/S10-walls/phone--02-department-wall.png)
  - No search results: [`../screens/S10-walls/phone--03-no-search-results.png`](../screens/S10-walls/phone--03-no-search-results.png)
  - Loading: [`../screens/S10-walls/phone--04-loading.png`](../screens/S10-walls/phone--04-loading.png)
  - Error: [`../screens/S10-walls/phone--05-error.png`](../screens/S10-walls/phone--05-error.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Title 'Walls' + scope line ('Open to every KU student.' / department only), 'New post'. Switch General | {Department}. Search input. Sort Newest/Most upvoted. Feed of PostCards.

## Components
SegmentedSwitch, SearchInput, PostCard, StateBlock, Button. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/walls/general/posts`, `GET /api/walls/department/{id}/posts` with `q`, `tag`, `sort`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Search (title and tag).

## Actions and interactions
Switch wall, search, sort, vote, open post, new post. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-009: another department's wall URL → 'You don't have access' (S25, Q-06b). Admin sees all read-only (Q-06d). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
General wall · Department wall · No search results · Loading · Error.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Walls API.

## Edge cases
Search matches highlighted with `highlight-soft` (Recommendation from DS).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Search returns posts whose title or tags match (AC9); other department URL shows no-access (AC4).
- [ ] Spec AC: AC4, AC9.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
