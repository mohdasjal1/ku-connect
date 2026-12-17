# S07 · My batch: batchmates

| | |
|---|---|
| Screen ID | S07 (spec page P7) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/batch/members` (Recommendation) |
| Requirements | FR-010, FR-015 |
| Tasks | T-07 |
| Acceptance criteria | AC14 |

## Purpose
See everyone in the batch and message them.

## Entry points and destinations
- **Entry:** Batch tab 'Batchmates'.
- **Destinations:** S12 Chat / new request.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Batchmates.dc.html`](../prototypes/Batchmates.dc.html)
- Prototype (phone): [`../prototypes/Batchmates-phone.dc.html`](../prototypes/Batchmates-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - List: [`../screens/S07-batchmates/desktop--01-list.png`](../screens/S07-batchmates/desktop--01-list.png)
  - Loading: [`../screens/S07-batchmates/desktop--02-loading.png`](../screens/S07-batchmates/desktop--02-loading.png)
- Phone references (390 px wide, 2×):
  - List: [`../screens/S07-batchmates/phone--01-list.png`](../screens/S07-batchmates/phone--01-list.png)
  - Loading: [`../screens/S07-batchmates/phone--02-loading.png`](../screens/S07-batchmates/phone--02-loading.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Same batch header + tabs. Hint 'Message anyone. Your first message goes as a request until they accept.' List 'A to Z · 43 members' of Identity rows with trailing action.

## Components
Identity with action, Button sm, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/batch/members` with `relation` per row. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Row action by relation: 'Message' (none) → compose request; 'Request sent' (disabled); 'Open chat' (accepted) → S12; 'You' (self, no action); cooldown → disabled + 'You can't message this person right now' (Q-06g). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Blocked users (either direction) never listed (BR-007). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
List · Loading.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
People API.

## Edge cases
Two people with same name: department and batch shown.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] After a block neither sees the other here (AC14).
- [ ] Spec AC: AC14.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
