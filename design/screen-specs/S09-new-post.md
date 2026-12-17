# S09 · New / edit post

| | |
|---|---|
| Screen ID | S09 (spec page P9) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Student |
| Route | `/posts/new, /posts/[id]/edit` (Recommendation) |
| Requirements | FR-020 |
| Tasks | T-06 (API T-05) |
| Acceptance criteria | AC5 |

## Purpose
Write a post on one of the walls the student can use.

## Entry points and destinations
- **Entry:** 'New post' on S06/S10, Home.
- **Destinations:** S08 of the new post (or back to wall). Cancel → previous page.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/NewPost.dc.html`](../prototypes/NewPost.dc.html)
- Prototype (phone): [`../prototypes/NewPost-phone.dc.html`](../prototypes/NewPost-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Filled in: [`../screens/S09-new-post/desktop--01-filled-in.png`](../screens/S09-new-post/desktop--01-filled-in.png)
  - Missing title: [`../screens/S09-new-post/desktop--02-missing-title.png`](../screens/S09-new-post/desktop--02-missing-title.png)
  - Posting: [`../screens/S09-new-post/desktop--03-posting.png`](../screens/S09-new-post/desktop--03-posting.png)
- Phone references (390 px wide, 2×):
  - Filled in: [`../screens/S09-new-post/phone--01-filled-in.png`](../screens/S09-new-post/phone--01-filled-in.png)
  - Missing title: [`../screens/S09-new-post/phone--02-missing-title.png`](../screens/S09-new-post/phone--02-missing-title.png)
  - Posting: [`../screens/S09-new-post/phone--03-posting.png`](../screens/S09-new-post/phone--03-posting.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Header 'New post' with Cancel. 'Post on' choice: My batch (BSCS 2027 only) · Computer Science (Your department only) · General (Every KU student). Title with counter 31 / 150. Details with counter / 2,000. Tags (up to 3) chips + 'Add a tag'. Toggle 'This is a question' with help 'You can accept the best reply. Its author gets 10 points.' Primary 'Post to {wall}'.

## Components
Field, SegmentedSwitch/radio cards, Tag chips, Toggle, Button, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Walls available to the user (from `/api/me`). Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Wall (required). Title (required ≤150; error 'Add a title. Every post needs one.'). Details (≤2,000; required per Q-12). Tags (≤3). Question flag.

## Actions and interactions
Submit → `POST /api/posts`; edit → `PATCH`. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-016 limits; BR-022 tags. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Filled in · Missing title · Posting ('Posting…').

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Walls API.

## Edge cases
Edit variant undesigned (Q-06e): title 'Edit post', wall locked, 'Save changes'.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Post appears immediately for its author (AC5).
- [ ] Spec AC: AC5.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
