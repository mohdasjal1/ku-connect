# S11 · Messages (Chats / Requests)

| | |
|---|---|
| Screen ID | S11 (spec page P13, P14) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/messages, /messages/requests` (Recommendation) |
| Requirements | FR-012 |
| Tasks | T-09 (API T-08) |
| Acceptance criteria | AC11 |

## Purpose
Inbox of accepted chats and incoming requests.

## Entry points and destinations
- **Entry:** Messages icon (every page header, with pending count), Home 'Review'.
- **Destinations:** S12 Chat, S13 Discover ('Find people').

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Messages.dc.html`](../prototypes/Messages.dc.html)
- Prototype (phone): [`../prototypes/Messages-phone.dc.html`](../prototypes/Messages-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Chats: [`../screens/S11-messages/desktop--01-chats.png`](../screens/S11-messages/desktop--01-chats.png)
  - Requests: [`../screens/S11-messages/desktop--02-requests.png`](../screens/S11-messages/desktop--02-requests.png)
  - Empty: [`../screens/S11-messages/desktop--03-empty.png`](../screens/S11-messages/desktop--03-empty.png)
  - Loading: [`../screens/S11-messages/desktop--04-loading.png`](../screens/S11-messages/desktop--04-loading.png)
- Phone references (390 px wide, 2×):
  - Chats: [`../screens/S11-messages/phone--01-chats.png`](../screens/S11-messages/phone--01-chats.png)
  - Requests: [`../screens/S11-messages/phone--02-requests.png`](../screens/S11-messages/phone--02-requests.png)
  - Empty: [`../screens/S11-messages/phone--03-empty.png`](../screens/S11-messages/phone--03-empty.png)
  - Loading: [`../screens/S11-messages/phone--04-loading.png`](../screens/S11-messages/phone--04-loading.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Desktop: two panes (list left with tabs Chats | Requests (count), chat right). Phone: list only; tapping opens S12. 'Find people' link to Discover.

## Components
Tabs, Identity rows with last message and time, `kc-count`, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/conversations?tab=`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Open chat/request; Accept / Decline / Block on a request (in S12 request banner). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Requests show sender name, department, batch only. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Chats · Requests · Empty · Loading.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Messaging API.

## Edge cases
Blocked users removed from both tabs.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Receiver sees request with name, department and batch and can accept, decline or block (AC11).
- [ ] Spec AC: AC11.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
