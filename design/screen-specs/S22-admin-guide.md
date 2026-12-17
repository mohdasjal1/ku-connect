# S22 · Admin: First things first editor

| | |
|---|---|
| Screen ID | S22 (spec page P24) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Admin |
| Route | `/admin/guide` (Recommendation) |
| Requirements | FR-037 |
| Tasks | T-17 |
| Acceptance criteria | AC24 |

## Purpose
Create, edit and delete guide pages.

## Entry points and destinations
- **Entry:** Admin sidebar.
- **Destinations:** —

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/AdminGuide.dc.html`](../prototypes/AdminGuide.dc.html)
- Prototype (phone): [`../prototypes/AdminGuide-phone.dc.html`](../prototypes/AdminGuide-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Pages: [`../screens/S22-admin-guide/desktop--01-pages.png`](../screens/S22-admin-guide/desktop--01-pages.png)
  - Edit and save: [`../screens/S22-admin-guide/desktop--02-edit-and-save.png`](../screens/S22-admin-guide/desktop--02-edit-and-save.png)
  - Delete confirm: [`../screens/S22-admin-guide/desktop--03-delete-confirm.png`](../screens/S22-admin-guide/desktop--03-delete-confirm.png)
- Phone references (390 px wide, 2×):
  - Pages: [`../screens/S22-admin-guide/phone--01-pages.png`](../screens/S22-admin-guide/phone--01-pages.png)
  - Edit and save: [`../screens/S22-admin-guide/phone--02-edit-and-save.png`](../screens/S22-admin-guide/phone--02-edit-and-save.png)
  - Delete confirm: [`../screens/S22-admin-guide/phone--03-delete-confirm.png`](../screens/S22-admin-guide/phone--03-delete-confirm.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
List '6 pages' with 'New page', each row title + 'Edited 2 days ago' + Edit. Editor: Title, Section select, Last checked, Content (Markdown) with toolbar B / H2 / List / Link, Save. Delete confirm dialog.

## Components
List rows, Field, MarkdownEditor, Button, Dialog. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Guide admin API. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Title (required), Section, Last checked, Content (required).

## Actions and interactions
New, Edit, Save, Delete (confirm). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Fields beyond spec (section, last checked): Q-15. Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Pages · Edit and save · Delete confirm.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Below 960 px: top bar + bottom tab bar, single column, phone gutter 16 px. From 960 px: left sidebar 248 px, content centred at max 720 px (wider two-pane layouts where drawn). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Guide API.

## Edge cases
Reorder pages: spec has `order` but no reorder UI — Recommendation: number field in editor.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Only admin can open (AC24).
- [ ] Spec AC: AC24.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
