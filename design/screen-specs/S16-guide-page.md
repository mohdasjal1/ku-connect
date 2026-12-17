# S16 · First things first: page

| | |
|---|---|
| Screen ID | S16 (spec page P18) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | All |
| Route | `/guide/[slug]` (Recommendation) |
| Requirements | FR-032 |
| Tasks | T-17 |
| Acceptance criteria | AC25 |

## Purpose
Read one guide page.

## Entry points and destinations
- **Entry:** S15.
- **Destinations:** S15.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/GuidePage.dc.html`](../prototypes/GuidePage.dc.html)
- Prototype (phone): [`../prototypes/GuidePage-phone.dc.html`](../prototypes/GuidePage-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Article: [`../screens/S16-guide-page/desktop--01-article.png`](../screens/S16-guide-page/desktop--01-article.png)
  - Page not found: [`../screens/S16-guide-page/desktop--02-page-not-found.png`](../screens/S16-guide-page/desktop--02-page-not-found.png)
- Phone references (390 px wide, 2×):
  - Article: [`../screens/S16-guide-page/phone--01-article.png`](../screens/S16-guide-page/phone--01-article.png)
  - Page not found: [`../screens/S16-guide-page/phone--02-page-not-found.png`](../screens/S16-guide-page/phone--02-page-not-found.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Breadcrumb, section label, title, meta ('18 min · About 1.4 km · flat · shade for half of it'), intro, numbered steps, sub-sections.

## Components
Typography, numbered list, StateBlock. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/guide/{slug}`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
Back. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Content is Markdown (Q-15/Q-21) rendered without raw HTML. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Article · Page not found.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Guide API.

## Edge cases
Unknown slug → 'Page not found' state.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Renders headings, lists and links from stored content.
- [ ] Spec AC: AC25.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
