# S02 · Log in

| | |
|---|---|
| Screen ID | S02 (spec page P3) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Visitor |
| Route | `/login` (Recommendation) |
| Requirements | FR-005, FR-006 |
| Tasks | T-03 |
| Acceptance criteria | AC3, AC22 |

## Purpose
Sign in with email and password, or one click on a demo account for evaluators.

## Entry points and destinations
- **Entry:** Landing, Sign up ('Log in'), Forgot password ('Back to log in'), redirect from protected pages (`?next=`).
- **Destinations:** S05 Home (students), S20 Admin users (admin), S04 Forgot password, S03 Sign up.

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Login.dc.html`](../prototypes/Login.dc.html)
- Prototype (phone): [`../prototypes/Login-phone.dc.html`](../prototypes/Login-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - Default: [`../screens/S02-login/desktop--01-default.png`](../screens/S02-login/desktop--01-default.png)
  - Wrong password: [`../screens/S02-login/desktop--02-wrong-password.png`](../screens/S02-login/desktop--02-wrong-password.png)
  - Signing in: [`../screens/S02-login/desktop--03-signing-in.png`](../screens/S02-login/desktop--03-signing-in.png)
  - Banned account: [`../screens/S02-login/desktop--04-banned-account.png`](../screens/S02-login/desktop--04-banned-account.png)
- Phone references (390 px wide, 2×):
  - Default: [`../screens/S02-login/phone--01-default.png`](../screens/S02-login/phone--01-default.png)
  - Wrong password: [`../screens/S02-login/phone--02-wrong-password.png`](../screens/S02-login/phone--02-wrong-password.png)
  - Signing in: [`../screens/S02-login/phone--03-signing-in.png`](../screens/S02-login/phone--03-signing-in.png)
  - Banned account: [`../screens/S02-login/phone--04-banned-account.png`](../screens/S02-login/phone--04-banned-account.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Centred auth card: 'Welcome back' + sub line, Email, Password, 'Forgot password?', primary 'Log in', link to sign up. Second panel 'For evaluators · Demo accounts' listing accounts with 'Sign in' buttons (desktop: side by side; phone: stacked below).

## Components
Field, Button, Identity (demo rows), StateBlock notices (error). See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Demo accounts from `GET /api/auth/demo-accounts` (Proposed): Hira Khan (UBIT · BSCS 2027 · fresher), Bilal Ahmed (Pharmacy · PharmD 2024 · senior), Sana Qureshi (Mass Communication · BS 2027 · fresher), Usman Raza (BBA 2025), Admin. Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Email (required, email format). Password (required).

## Actions and interactions
'Log in' → authenticate; success redirects to `next` or Home. Demo 'Sign in' → one-click sign-in (Q-08). 'Forgot password?' → S04. General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
Banned users cannot log in (BR-015) and see 'This account has been suspended.' Wrong credentials show one generic message (no account enumeration). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
Default · Wrong password ('That email and password don't match. Check for typos, or reset your password.') · Signing in ('Logging in…', button disabled) · Banned account.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Public screen: public header (wordmark and links, see [NAVIGATION_MAP visitor navigation](../NAVIGATION_MAP.md#visitor-navigation)), no tab bar and no sidebar at any width. Phone: single column, gutter 16 px; desktop: layout as drawn (centred card or two-column hero). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
Supabase Auth; demo-login route (Proposed, flag `DEMO_LOGIN_ENABLED`).

## Edge cases
Demo list hidden when the flag is off. The approved screen says 'Demo data is made up. Accounts reset every night.' (no reset job exists in spec, Q-29). One-click Admin on a public deploy is a risk (Q-26). Supabase project paused → generic server error notice.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Each demo account signs in with one click (AC3).
- [ ] Spec AC: AC3, AC22.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
