# S12 · Chat

| | |
|---|---|
| Screen ID | S12 (spec page P15) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Participants |
| Route | `/messages/[conversationId]` (Recommendation) |
| Requirements | FR-011…FR-017 |
| Tasks | T-09 (API T-08) |
| Acceptance criteria | AC10, AC12, AC13, AC14 |

## Purpose
One-to-one text chat; request banner for pending requests.

## Entry points and destinations
- **Entry:** S11, S07/S13 'Message'/'Open chat'.
- **Destinations:** S11 (back).

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Chat.dc.html`](../prototypes/Chat.dc.html)
- Prototype (phone): [`../prototypes/Chat-phone.dc.html`](../prototypes/Chat-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Live chat: [`../screens/S12-chat/desktop--01-live-chat.png`](../screens/S12-chat/desktop--01-live-chat.png)
  - Message failed: [`../screens/S12-chat/desktop--02-message-failed.png`](../screens/S12-chat/desktop--02-message-failed.png)
  - Block confirm: [`../screens/S12-chat/desktop--03-block-confirm.png`](../screens/S12-chat/desktop--03-block-confirm.png)
  - Blocked: [`../screens/S12-chat/desktop--04-blocked.png`](../screens/S12-chat/desktop--04-blocked.png)
  - My request pending: [`../screens/S12-chat/desktop--05-my-request-pending.png`](../screens/S12-chat/desktop--05-my-request-pending.png)
- Phone references (390 px wide, 2×):
  - Live chat: [`../screens/S12-chat/phone--01-live-chat.png`](../screens/S12-chat/phone--01-live-chat.png)
  - Message failed: [`../screens/S12-chat/phone--02-message-failed.png`](../screens/S12-chat/phone--02-message-failed.png)
  - Block confirm: [`../screens/S12-chat/phone--03-block-confirm.png`](../screens/S12-chat/phone--03-block-confirm.png)
  - Blocked: [`../screens/S12-chat/phone--04-blocked.png`](../screens/S12-chat/phone--04-blocked.png)
  - My request pending: [`../screens/S12-chat/phone--05-my-request-pending.png`](../screens/S12-chat/phone--05-my-request-pending.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Header: back, Identity (name · department · batch), ⋯ (Block). System line 'Request accepted · Sunday'. Bubbles (others left on paper-raised, own right), times, date separators. Composer + send button. Request banner for incoming requests with Accept (primary), Decline, Block.

## Components
Identity, MessageBubble, ComposerBar, Dialog (block), Menu, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/conversations/{id}` + Realtime subscription on `Message`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Message (required, ≤1,000).

## Actions and interactions
Send (`POST …/messages`, optimistic bubble with clientId); Retry failed; Block (confirm dialog); Accept/Decline/Block on request. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-004 composer disabled (spec 'Waiting for them to accept', prototype 'Waiting for {name} to accept', Q-27); BR-005; BR-006; BR-007 (block dialog copy: 'You won't be able to message each other…'; 'They aren't told you blocked them.'). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Live chat · Message failed (copy per spec 'Not sent, tap to retry', Q-04) · Block confirm · Blocked · My request pending.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Messaging API + Supabase Realtime + RLS.

## Edge cases
Message to someone who blocked you appears sent (BR-007). Connection lost → failed bubble + retry. Own bubble colour: Q-02. Phone shows top bar and chat header (Q-18).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Message appears in the other's open chat within 3 s (AC12); second message before acceptance impossible (AC10).
- [ ] Spec AC: AC10, AC12, AC13, AC14.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
