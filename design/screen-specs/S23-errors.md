# S23 · Errors (404, server error, offline)

| | |
|---|---|
| Screen ID | S23 (spec page P25) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | All |
| Route | `not-found / error boundary / offline banner` (Recommendation) |
| Requirements | FR-039 |
| Tasks | T-04 |
| Acceptance criteria | AC25 |

## Purpose
Friendly recovery from missing pages, server errors and lost connection.

## Entry points and destinations
- **Entry:** Any.
- **Destinations:** S05 Home, S10 wall.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Error.dc.html`](../prototypes/Error.dc.html)
- Prototype (phone): [`../prototypes/Error-phone.dc.html`](../prototypes/Error-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Not found (404): [`../screens/S23-errors/desktop--01-not-found-404.png`](../screens/S23-errors/desktop--01-not-found-404.png)
  - Server error: [`../screens/S23-errors/desktop--02-server-error.png`](../screens/S23-errors/desktop--02-server-error.png)
  - Offline: [`../screens/S23-errors/desktop--03-offline.png`](../screens/S23-errors/desktop--03-offline.png)
- Phone references (390 px wide, 2×):
  - Not found (404): [`../screens/S23-errors/phone--01-not-found-404.png`](../screens/S23-errors/phone--01-not-found-404.png)
  - Server error: [`../screens/S23-errors/phone--02-server-error.png`](../screens/S23-errors/phone--02-server-error.png)
  - Offline: [`../screens/S23-errors/phone--03-offline.png`](../screens/S23-errors/phone--03-offline.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Centered StateBlock: big code (404/500), title ('This page took a wrong turn' / 'Something went wrong on our side' / 'You're offline'), one line, actions ('Go to Home', 'Ask on the wall', 'Try again').

## Components
StateBlock, Button. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
None. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Go to Home; Try again (reload/retry); Ask on the wall. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Never show stack traces. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Not found (404) · Server error · Offline.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
None.

## Edge cases
Visitors: 'Go to Home' goes to Landing (Recommendation).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Unbuilt modules never show these errors (AC25).
- [ ] Spec AC: AC25.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
