# S13 · Discover

| | |
|---|---|
| Screen ID | S13 (spec page P12) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/discover` (Recommendation) |
| Requirements | FR-018, FR-011, FR-016 |
| Tasks | T-07 (requests T-08/T-09) |
| Acceptance criteria | AC14, AC15 |

## Purpose
Find students across KU by name, department and batch, and send a request.

## Entry points and destinations
- **Entry:** More, Messages 'Find people', Home.
- **Destinations:** Request composer (sheet/dialog), S12.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Discover.dc.html`](../prototypes/Discover.dc.html)
- Prototype (phone): [`../prototypes/Discover-phone.dc.html`](../prototypes/Discover-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Results: [`../screens/S13-discover/desktop--01-results.png`](../screens/S13-discover/desktop--01-results.png)
  - Send request: [`../screens/S13-discover/desktop--02-send-request.png`](../screens/S13-discover/desktop--02-send-request.png)
  - Request sent: [`../screens/S13-discover/desktop--03-request-sent.png`](../screens/S13-discover/desktop--03-request-sent.png)
  - Daily limit: [`../screens/S13-discover/desktop--04-daily-limit.png`](../screens/S13-discover/desktop--04-daily-limit.png)
  - No results: [`../screens/S13-discover/desktop--05-no-results.png`](../screens/S13-discover/desktop--05-no-results.png)
  - Loading: [`../screens/S13-discover/desktop--06-loading.png`](../screens/S13-discover/desktop--06-loading.png)
  - Before searching: [`../screens/S13-discover/desktop--07-before-searching.png`](../screens/S13-discover/desktop--07-before-searching.png)
- Phone references (390 px wide, 2×):
  - Results: [`../screens/S13-discover/phone--01-results.png`](../screens/S13-discover/phone--01-results.png)
  - Send request: [`../screens/S13-discover/phone--02-send-request.png`](../screens/S13-discover/phone--02-send-request.png)
  - Request sent: [`../screens/S13-discover/phone--03-request-sent.png`](../screens/S13-discover/phone--03-request-sent.png)
  - Daily limit: [`../screens/S13-discover/phone--04-daily-limit.png`](../screens/S13-discover/phone--04-daily-limit.png)
  - No results: [`../screens/S13-discover/phone--05-no-results.png`](../screens/S13-discover/phone--05-no-results.png)
  - Loading: [`../screens/S13-discover/phone--06-loading.png`](../screens/S13-discover/phone--06-loading.png)
  - Before searching: [`../screens/S13-discover/phone--07-before-searching.png`](../screens/S13-discover/phone--07-before-searching.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Title + line 'Find students across KU. You only see names, departments and batches.' Search input, Department and Batch selects. Result list of Identity rows with 'Message'. Request composer sheet with one message field and 'Send request'.

## Components
SearchInput, FilterSelect, Identity with action, Dialog/sheet, Field, Button, StateBlock, Toast. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/people`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Search text; department; batch; request message (required, ≤1,000).

## Actions and interactions
Search/filter; 'Message' → composer; 'Send request' → `POST /api/conversations`. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-007 blocked never appear; BR-008 limit (spec copy 'Daily request limit reached'; prototype copy differs, Q-28); BR-006 cooldown. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Results · Send request · Request sent · Daily limit · No results ('No one called "Shahzaib" in Pharmacy 2027', 'Clear filters') · Loading · Before searching ('Meet people outside your batch').

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
People + Messaging API.

## Edge cases
Request to a blocker shows 'Request sent' but is not delivered.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] 21st request refused (AC15); blocked users absent (AC14).
- [ ] Spec AC: AC14, AC15.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
