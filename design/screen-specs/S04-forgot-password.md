# S04 · Forgot password

| | |
|---|---|
| Screen ID | S04 (spec page P4) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Visitor |
| Route | `/forgot-password` (Recommendation) |
| Requirements | FR-007 |
| Tasks | T-03 |
| Acceptance criteria | — |

## Purpose
Request a password reset email.

## Entry points and destinations
- **Entry:** Log in 'Forgot password?'.
- **Destinations:** S02 (Back to log in); email link → S24 Set new password (undesigned).

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Forgot.dc.html`](../prototypes/Forgot.dc.html)
- Prototype (phone): [`../prototypes/Forgot-phone.dc.html`](../prototypes/Forgot-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S04-forgot-password/desktop--01-default.png`](../screens/S04-forgot-password/desktop--01-default.png)
  - Invalid email: [`../screens/S04-forgot-password/desktop--02-invalid-email.png`](../screens/S04-forgot-password/desktop--02-invalid-email.png)
  - Link sent: [`../screens/S04-forgot-password/desktop--03-link-sent.png`](../screens/S04-forgot-password/desktop--03-link-sent.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S04-forgot-password/phone--01-default.png`](../screens/S04-forgot-password/phone--01-default.png)
  - Invalid email: [`../screens/S04-forgot-password/phone--02-invalid-email.png`](../screens/S04-forgot-password/phone--02-invalid-email.png)
  - Link sent: [`../screens/S04-forgot-password/phone--03-link-sent.png`](../screens/S04-forgot-password/phone--03-link-sent.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Auth card: 'Reset your password', one line, Email, primary 'Send reset link', 'Back to log in'. After sending: 'Check your email' panel with 'Didn't get it? Try again'.

## Components
Field, Button, StateBlock notice. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
None. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Email (required, valid; error 'Enter a full email address, like name@gmail.com.').

## Actions and interactions
'Send reset link' → `POST /api/auth/forgot-password`; always shows the 'Check your email' state. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Do not reveal whether the email exists ('If an account uses … a reset link is on its way'). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Default · Invalid email · Link sent.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Public screen: public header (wordmark and links, see [NAVIGATION_MAP visitor navigation](../NAVIGATION_MAP.md#visitor-navigation)), no tab bar and no sidebar at any width. Phone: single column, gutter 16 px; desktop: layout as drawn (centred card or two-column hero). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Supabase reset email (rate-limited on free plan, Q-07).

## Edge cases
Rate limit reached → generic error with retry later.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Reset email arrives and S24 sets a new password (manual test).
- [ ] Spec AC: —.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
