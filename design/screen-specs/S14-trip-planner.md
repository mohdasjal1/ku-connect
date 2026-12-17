# S14 · Trip planner

| | |
|---|---|
| Screen ID | S14 (spec page P16) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Visitor, Student, Admin |
| Route | `/trip` (Recommendation) |
| Requirements | FR-026…FR-031 |
| Tasks | T-12 (engine T-11, data T-10) |
| Acceptance criteria | AC18–AC21 |

## Purpose
Door-to-department route options with sources and a map.

## Entry points and destinations
- **Entry:** Trip tab, Landing, Home 'Change'.
- **Destinations:** S03 (visitor saving), S05 (saved trip).

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Trip.dc.html`](../prototypes/Trip.dc.html)
- Prototype (phone): [`../prototypes/Trip-phone.dc.html`](../prototypes/Trip-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Home to KU: [`../screens/S14-trip-planner/desktop--01-home-to-ku.png`](../screens/S14-trip-planner/desktop--01-home-to-ku.png)
  - KU to home: [`../screens/S14-trip-planner/desktop--02-ku-to-home.png`](../screens/S14-trip-planner/desktop--02-ku-to-home.png)
  - Saved: [`../screens/S14-trip-planner/desktop--03-saved.png`](../screens/S14-trip-planner/desktop--03-saved.png)
  - Visitor: [`../screens/S14-trip-planner/desktop--04-visitor.png`](../screens/S14-trip-planner/desktop--04-visitor.png)
  - Area not covered: [`../screens/S14-trip-planner/desktop--05-area-not-covered.png`](../screens/S14-trip-planner/desktop--05-area-not-covered.png)
  - Loading: [`../screens/S14-trip-planner/desktop--06-loading.png`](../screens/S14-trip-planner/desktop--06-loading.png)
  - Before input: [`../screens/S14-trip-planner/desktop--07-before-input.png`](../screens/S14-trip-planner/desktop--07-before-input.png)
- Phone references (390 px wide, 2×):
  - Home to KU: [`../screens/S14-trip-planner/phone--01-home-to-ku.png`](../screens/S14-trip-planner/phone--01-home-to-ku.png)
  - KU to home: [`../screens/S14-trip-planner/phone--02-ku-to-home.png`](../screens/S14-trip-planner/phone--02-ku-to-home.png)
  - Saved: [`../screens/S14-trip-planner/phone--03-saved.png`](../screens/S14-trip-planner/phone--03-saved.png)
  - Visitor: [`../screens/S14-trip-planner/phone--04-visitor.png`](../screens/S14-trip-planner/phone--04-visitor.png)
  - Area not covered: [`../screens/S14-trip-planner/phone--05-area-not-covered.png`](../screens/S14-trip-planner/phone--05-area-not-covered.png)
  - Loading: [`../screens/S14-trip-planner/phone--06-loading.png`](../screens/S14-trip-planner/phone--06-loading.png)
  - Before input: [`../screens/S14-trip-planner/phone--07-before-input.png`](../screens/S14-trip-planner/phone--07-before-input.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Title + line 'Door to department: chingchi, bus, KU point and the walk from the gate.' Direction switch Home to KU | KU to home. From (area input + 'Drop a pin'), To (department select). Results: up to 3 option cards ('Option 1 · Fastest · 2 changes', '64 min', 'about Rs 100 + point fare') with RouteLegs (plate, instruction, fare, source line, minutes). Map panel with path. 'Save trip'. Desktop: form + results left, map right; phone: stacked.

## Components
SegmentedSwitch, Field, Button, TripOptionCard, RouteLeg, MapPanel, StateBlock notices. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
`GET /api/trip/areas`, `GET /api/trip/destinations`, `POST /api/trip/plan`, `GET/PUT /api/trip/saved`. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
From: area (autocomplete) or pin. To: department (default own). Direction.

## Actions and interactions
Plan; switch direction (re-plan); Save (student) or sign-up prompt (visitor). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-017 every leg has source + last checked; stale ≤ 2024 shows 'may have changed' (June 2025 point data does not; DAR Lab Oct 2024 does). BR-025 ranking. BR-018 home private. Fares 'to be confirmed' for points. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Home to KU · KU to home · Saved · Visitor · Area not covered ('We don't cover this area yet' + gate walk) · Loading · Before input. Undesigned: 'Walking directions coming soon', 'Area not recognized, drop a pin' (Q-06f).

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Trip API + seeded transport data (T-10). Map library Q-10.

## Edge cases
All route/fare/time values in the prototype are illustrative until T-10 data exists. Visitor shell: Q-06c.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] 1–3 options with every leg, total time, fare and map (AC18); sources (AC19); not-covered (AC20); visitor can plan, save needs signup (AC21).
- [ ] Spec AC: AC18–AC21.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
