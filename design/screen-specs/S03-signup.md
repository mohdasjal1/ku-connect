# S03 · Sign up (3 steps)

| | |
|---|---|
| Screen ID | S03 (spec page P2) |
| Status | Design **Approved** (prototype + exported references). Behaviour from spec unless labelled. |
| Roles | Visitor |
| Route | `/signup` (Recommendation) |
| Requirements | FR-002, FR-003, FR-004 |
| Tasks | T-03 |
| Acceptance criteria | AC1, AC2 |

## Purpose
Create an account in three steps and land in the student's batch immediately.

## Entry points and destinations
- **Entry:** Landing, Log in, Trip 'Save' prompt (visitor).
- **Destinations:** S06 My batch (after success).

## Design references (relative paths)
- Prototype (desktop, interactive, reference only): [`../prototypes/Signup.dc.html`](../prototypes/Signup.dc.html)
- Prototype (phone): [`../prototypes/Signup-phone.dc.html`](../prototypes/Signup-phone.dc.html)
- Desktop references (1280 px wide, 2×):
  - 1 · Account: [`../screens/S03-signup/desktop--01-1-account.png`](../screens/S03-signup/desktop--01-1-account.png)
  - 1 · Email taken: [`../screens/S03-signup/desktop--02-1-email-taken.png`](../screens/S03-signup/desktop--02-1-email-taken.png)
  - 2 · Program: [`../screens/S03-signup/desktop--03-2-program.png`](../screens/S03-signup/desktop--03-2-program.png)
  - 3 · Voucher: [`../screens/S03-signup/desktop--04-3-voucher.png`](../screens/S03-signup/desktop--04-3-voucher.png)
  - 3 · Uploading: [`../screens/S03-signup/desktop--05-3-uploading.png`](../screens/S03-signup/desktop--05-3-uploading.png)
  - 3 · File too big: [`../screens/S03-signup/desktop--06-3-file-too-big.png`](../screens/S03-signup/desktop--06-3-file-too-big.png)
  - Success: [`../screens/S03-signup/desktop--07-success.png`](../screens/S03-signup/desktop--07-success.png)
- Phone references (390 px wide, 2×):
  - 1 · Account: [`../screens/S03-signup/phone--01-1-account.png`](../screens/S03-signup/phone--01-1-account.png)
  - 1 · Email taken: [`../screens/S03-signup/phone--02-1-email-taken.png`](../screens/S03-signup/phone--02-1-email-taken.png)
  - 2 · Program: [`../screens/S03-signup/phone--03-2-program.png`](../screens/S03-signup/phone--03-2-program.png)
  - 3 · Voucher: [`../screens/S03-signup/phone--04-3-voucher.png`](../screens/S03-signup/phone--04-3-voucher.png)
  - 3 · Uploading: [`../screens/S03-signup/phone--05-3-uploading.png`](../screens/S03-signup/phone--05-3-uploading.png)
  - 3 · File too big: [`../screens/S03-signup/phone--06-3-file-too-big.png`](../screens/S03-signup/phone--06-3-file-too-big.png)
  - Success: [`../screens/S03-signup/phone--07-success.png`](../screens/S03-signup/phone--07-success.png)

The dark "Prototype state" bar at the top of each image is a review tool, not part of the UI.

## Layout and hierarchy
Auth card with a 3-step stepper (Your account · Your program · Fee voucher). Step 1: Full name, Email, Password, Continue. Step 2: Faculty, Department, Program, Intake year selects, Back/Continue. Step 3: voucher drop zone, Back/'Create account'. Success: batch stamp and welcome.

## Components
Stepper, Field (text, email, password, select, `kc-drop`), Button, BatchStamp (success), StateBlock notice. See [`../COMPONENT_LIBRARY.md`](../COMPONENT_LIBRARY.md).

## Data
Structure lists from `GET /api/structure` (Proposed). Contracts: [`../../docs/API_CONTRACTS.md`](../../docs/API_CONTRACTS.md) (all Proposed).

## Fields and validation
Full name (required; help 'Shown to other students with your department and batch. Nothing else.'). Email (required, unique; help 'We never show your email to other students.'; error 'An account already uses this email. Log in instead?'). Password (≥ 8 characters). Faculty/Department/Program/Intake (required; help 'You can change it once later.'). Voucher (JPG, PNG or PDF, ≤ 5 MB).

## Actions and interactions
Continue validates the current step client-side; 'Create account' submits all data in one request (Q-20). General interaction rules: [`../INTERACTION_GUIDELINES.md`](../INTERACTION_GUIDELINES.md).

## Business rules and permissions
BR-001 instant activation; BR-024 voucher limits; voucher private (FR-004). Permission matrix: [`../../docs/USER_ROLES_AND_PERMISSIONS.md`](../../docs/USER_ROLES_AND_PERMISSIONS.md).

## States
1 · Account · 1 · Email taken · 2 · Program · 3 · Voucher · 3 · Uploading · 3 · File too big · Success.

Every list on this screen needs loading (skeleton), empty, error (notice + retry) and success feedback per the StateBlock rules, even where a state is not drawn.

## Responsive behaviour
Public screen: public header (wordmark and links, see [NAVIGATION_MAP visitor navigation](../NAVIGATION_MAP.md#visitor-navigation)), no tab bar and no sidebar at any width. Phone: single column, gutter 16 px; desktop: layout as drawn (centred card or two-column hero). Must work at 360 px (AC26). See [`../RESPONSIVE_GUIDELINES.md`](../RESPONSIVE_GUIDELINES.md).

## Accessibility
Landmarks (`header`, `nav`, `main`); one `h1` per page; visible focus ring; 44×44 px targets; labels above inputs; errors linked with `aria-describedby`; state changes announced via `role="status"` or `aria-live="polite"`; colour never the only cue; respect `prefers-reduced-motion`.

## Backend dependencies
`POST /api/auth/signup` (Proposed), Supabase Auth with email confirmation off (Q-07), private Storage bucket.

## Edge cases
Email taken is detected on submit (server) — Recommendation: also check on leaving step 1 via the same endpoint's 409. Network failure during upload: keep form data and show retry.

## Acceptance criteria (screen level)
- [ ] Matches the desktop and phone references for every listed state (tokens, spacing, copy), except items listed in [`../../docs/OPEN_QUESTIONS.md`](../../docs/OPEN_QUESTIONS.md).
- [ ] Completes in 3 steps and lands on My batch with no approval (AC1); rejects duplicate email and bad/large voucher (AC2).
- [ ] Spec AC: AC1, AC2.
- [ ] Usable at 360 px and desktop; keyboard-only path works; no axe violations of serious/critical level.
- [ ] Loading, empty, error and success states implemented.
