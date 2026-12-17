# S01 · Landing

| | |
|---|---|
| Screen ID | S01 (spec page P1) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Visitor (all roles can view) |
| Route | `/` (Recommendation) |
| Requirements | FR-001 |
| Tasks | T-04 |
| Acceptance criteria | AC25, AC26 |

## Purpose
Explain KU Connect in one screen and send visitors to Sign up, Log in, the trip planner or First things first.

## Entry points and destinations
- **Entry:** Direct URL, logout, links from auth pages.
- **Destinations:** S03 Sign up ('Find my batch', 'Sign up'), S02 Log in, S14 Trip ('Plan my trip to KU', 'Plan a trip'), S15 First things first.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Main.dc.html`](../prototypes/Main.dc.html)
- Prototype (phone): [`../prototypes/Landing-phone.dc.html`](../prototypes/Landing-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S01-landing/desktop--01-default.png`](../screens/S01-landing/desktop--01-default.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S01-landing/phone--01-default.png`](../screens/S01-landing/phone--01-default.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Desktop: top bar (wordmark, Plan a trip, First things first, Log in, Sign up), two-column hero (headline + CTAs left; a preview card of My batch and a sample trip right), three feature sections (batchmates, walls, trip planner), footer with the not-official note. Phone: single column, same order (separate phone prototype `Landing-phone.dc.html`).

## Components
Navigation (public top bar), Button (primary 'Find my batch', outlined 'Plan my trip to KU'), BatchStamp preview, Identity, PostCard preview, RouteLeg preview. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Static marketing copy. The preview cards use fictional sample data (not live). Recommendation: keep previews static in Phase 1. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
None.

## Actions and interactions
'Sign up'/'Find my batch' → S03. 'Log in' → S02. 'Plan my trip to KU'/'Plan a trip' → S14 (visitor). 'First things first' → S15. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Must show 'KU Connect is a student project and is not an official University of Karachi service.' (F1). No KU crest or official colours. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Single state (static). No loading/empty/error states needed beyond the global error page.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Public screen: public header (wordmark and links, see [NAVIGATION_MAP visitor navigation](../NAVIGATION_MAP.md#visitor-navigation)), no tab bar and no sidebar at any width. Phone: single column, gutter 16 px; desktop: layout as drawn (centred card or two-column hero). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
None.

## Edge cases
Signed-in user visiting `/`: Recommendation redirect to `/home` (admin to `/admin/users`).

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Hero line reads 'Meet your batch before day one.'; not-official note visible on phone and desktop.
- [ ] Spec AC: AC25, AC26.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
