# S06 · My batch: wall

| | |
|---|---|
| Screen ID | S06 (spec page P6) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student (own batch); Admin read-only (Q-06d) |
| Route | `/batch` (Recommendation) |
| Requirements | FR-008, FR-009, FR-022, FR-024 |
| Tasks | T-06 (API T-05) |
| Acceptance criteria | AC5, AC7, AC9 |

## Purpose
The batch's own wall: posts, replies count, votes.

## Entry points and destinations
- **Entry:** My batch tab, Home 'Open wall', signup success.
- **Destinations:** S08 Post detail, S09 New post (wall preset to batch), S07 Batchmates tab.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Batch.dc.html`](../prototypes/Batch.dc.html)
- Prototype (phone): [`../prototypes/Batch-phone.dc.html`](../prototypes/Batch-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Posts: [`../screens/S06-batch-wall/desktop--01-posts.png`](../screens/S06-batch-wall/desktop--01-posts.png)
  - Empty wall: [`../screens/S06-batch-wall/desktop--02-empty-wall.png`](../screens/S06-batch-wall/desktop--02-empty-wall.png)
  - Loading: [`../screens/S06-batch-wall/desktop--03-loading.png`](../screens/S06-batch-wall/desktop--03-loading.png)
  - Error: [`../screens/S06-batch-wall/desktop--04-error.png`](../screens/S06-batch-wall/desktop--04-error.png)
- Phone references (390 px wide, 2×):
  - Posts: [`../screens/S06-batch-wall/phone--01-posts.png`](../screens/S06-batch-wall/phone--01-posts.png)
  - Empty wall: [`../screens/S06-batch-wall/phone--02-empty-wall.png`](../screens/S06-batch-wall/phone--02-empty-wall.png)
  - Loading: [`../screens/S06-batch-wall/phone--03-loading.png`](../screens/S06-batch-wall/phone--03-loading.png)
  - Error: [`../screens/S06-batch-wall/phone--04-error.png`](../screens/S06-batch-wall/phone--04-error.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Header: BatchStamp 'UBIT · BSCS 2027', line 'Computer Science · BS Computer Science · 43 members', 'New post'. Tabs Wall / Batchmates · 43. Sort Newest / Most upvoted. Feed of PostCards (votes left; title; body clamp; author + points + batch + time; tags; reply count; Question/Answered labels).

## Components
BatchStamp, Tabs, SegmentedSwitch (sort), PostCard, Button, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/walls/batch/{batchId}/posts?sort=` (Proposed). Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None (search on this wall: Recommendation reuse S10 search; spec F6 search applies to all walls).

## Actions and interactions
Vote toggles (not on own). Card → S08. New post → S09. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-009 scope; BR-010 votes; points shown next to names on walls only. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Posts · Empty wall ('Who's joining? Say hi.' prompt) · Loading · Error (notice + retry).

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Walls API.

## Edge cases
First member: empty wall and only themselves in batchmates. Removed user author shows 'Removed user'.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] New post appears immediately for its author and on refresh for others (AC5).
- [ ] Spec AC: AC5, AC7, AC9.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
