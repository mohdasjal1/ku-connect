# S08 · Post detail

| | |
|---|---|
| Screen ID | S08 (spec page P8) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student with wall access; Admin read |
| Route | `/posts/[id]` (Recommendation) |
| Requirements | FR-020…FR-025 |
| Tasks | T-06 (API T-05) |
| Acceptance criteria | AC6, AC7, AC8 |

## Purpose
Read a post and its replies; reply, vote, accept, report, edit, delete.

## Entry points and destinations
- **Entry:** Any PostCard, Home rows, admin reports 'View'.
- **Destinations:** Back to wall; S09 edit; S12 via author name (Recommendation: tapping an author opens a request composer, per J1 step 4).

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Post.dc.html`](../prototypes/Post.dc.html)
- Prototype (phone): [`../prototypes/Post-phone.dc.html`](../prototypes/Post-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Question (asker view): [`../screens/S08-post-detail/desktop--01-question-asker-view.png`](../screens/S08-post-detail/desktop--01-question-asker-view.png)
  - Reported: [`../screens/S08-post-detail/desktop--02-reported.png`](../screens/S08-post-detail/desktop--02-reported.png)
  - Post menu open: [`../screens/S08-post-detail/desktop--03-post-menu-open.png`](../screens/S08-post-detail/desktop--03-post-menu-open.png)
  - Post removed: [`../screens/S08-post-detail/desktop--04-post-removed.png`](../screens/S08-post-detail/desktop--04-post-removed.png)
- Phone references (390 px wide, 2×):
  - Question (asker view): [`../screens/S08-post-detail/phone--01-question-asker-view.png`](../screens/S08-post-detail/phone--01-question-asker-view.png)
  - Reported: [`../screens/S08-post-detail/phone--02-reported.png`](../screens/S08-post-detail/phone--02-reported.png)
  - Post menu open: [`../screens/S08-post-detail/phone--03-post-menu-open.png`](../screens/S08-post-detail/phone--03-post-menu-open.png)
  - Post removed: [`../screens/S08-post-detail/phone--04-post-removed.png`](../screens/S08-post-detail/phone--04-post-removed.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Breadcrumb 'Walls / Computer Science'. Post card (labels Question/Answered, title, body, author line with points, tags, overflow ⋯). Replies header '3 replies' with Top/Newest. Accepted reply first with 'Accepted answer' band. Replies with one nested level. Reply composer.

## Components
PostCard, Menu, Dialog (delete), Field (textarea), Button, StateBlock, Identity. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/posts/{id}`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Reply body (required, ≤ 1,000).

## Actions and interactions
Vote; Reply; Reply to a reply (no third level); Accept (asker, question only; can change); ⋯ Edit/Delete (own) or Report (others, once); author name → message request. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-010 no vote on own content (prototype shows vote on own content — follow spec, Q-03); BR-011; BR-012 delete disabled with 'Has accepted answer'; BR-013; BR-014. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Question (asker view) · Reported · Post menu open · Post removed.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Walls API.

## Edge cases
Removed post: 'Post removed' state. Author banned: 'Removed user'.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Two levels only (AC6); one vote toggle, none on own (AC7); asker accepts one reply, +10 / +2 points (AC8).
- [ ] Spec AC: AC6, AC7, AC8.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
