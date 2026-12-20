# Testing guide

> Tool choice pending approval (Q-16). Recommended: **Vitest** + **React Testing Library** (unit, component), **Playwright** (integration through the browser, e2e, responsive, visual), **@axe-core/playwright** (accessibility). API integration tests run route handlers against a test Supabase database (separate project or schema; never the demo data).

## Test layers

| Layer | What | Where (Rec.) | Minimum per task |
|---|---|---|---|
| Unit | Pure rules (`src/server/rules`), serializers, trip algorithm, validation schemas | `*.test.ts` next to code | Every business rule the task touches |
| Component | UI components and states (render, props, roles, interactions) | `*.test.tsx` | Every drawn state of new components |
| API integration | Route handlers with a real DB: auth, authorisation, validation, rules, error codes | `tests/api/*` | Every endpoint and error code |
| E2E | User journeys J1–J7 in a browser | `tests/e2e/*.spec.ts` | The journeys the task affects |
| Forms | Required fields, limits, error copy, focus on first error, disabled while submitting | component + e2e | Each form |
| Navigation | Every tab/More item opens a page (AC25); back behaviour; redirects | e2e | T-04 + any route change |
| Auth & permissions | Visitor/student/admin/banned on every route and endpoint (matrix below) | API + e2e | Each protected route |
| Security and privacy | `npm run test:security` against a running app: response scan (AC16), admin guards (AC17), secret scan of the repo and `.next/static` | Vitest, live project | Before each release |
| Responsive | 360, 390, 768, 960, 1280, 1440 px; no horizontal scroll | Playwright viewports | Each screen |
| Accessibility | axe (no serious/critical), keyboard-only path, focus visible, labels, contrast | Playwright + manual | Each screen |
| States | Loading, empty, error, success for every list | component + e2e with mocked failures | Each list |
| Cross-browser | Chrome (desktop, Android emulation), Firefox, WebKit (Safari) | Playwright projects | Smoke per milestone |
| Visual comparison | Screenshot each state, compare with `design/screens/*` side by side | Playwright screenshots + human review | Each screen |
| Security | Response scanner for private fields, RLS denial, secret scan | `tests/security/*` | T-18 |

Visual comparison is a **human review** of side-by-side images (exact pixel matching against prototypes is not expected: prototypes use sample data and a review bar). Record differences in the PR.

## Auth and permissions

| Check | Expected |
|---|---|
| Visitor opens `/home` | Redirect to `/login?next=/home` |
| Student opens another department's wall | "You don't have access" (AC4) |
| Student opens `/admin/*` or calls `/api/admin/*` | 403 (AC24) |
| Banned user logs in | Refused with suspended message (AC22) |
| Browser anon/auth client inserts into any table | Denied (AC17) |
| Browser reads Message of a conversation it is not in | 0 rows (AC17) |
| Any student-facing response | No `email`, voucher, `lat/lng` of another user (AC16) |

## Per-screen checklist (copy into each UI PR)

```
Screen: S__ ________
[ ] Every drawn state implemented (list them) and matches desktop + phone references
[ ] Undrawn states: loading / empty / error / success implemented with StateBlock
[ ] Copy matches screen spec (sentence case, exact strings)
[ ] Tokens only (no raw hex / px outside scale)
[ ] 360 px: no horizontal scroll, nothing clipped, targets ≥ 44 px
[ ] ≥ 960 px: sidebar layout, content max width
[ ] Keyboard: tab order, focus ring, Esc closes dialogs, Enter submits
[ ] Screen reader: headings, labels, live region for async status
[ ] axe: 0 serious / critical
[ ] Permissions: visitor / student / admin / banned behaviour checked
[ ] Privacy: only name · department · batch for other people
[ ] Tests added (component + e2e) and passing
```

## Using Superpowers skills

- **`superpowers:test-driven-development`:** write the failing test (unit or API) for each rule before the code; watch it fail for the right reason; implement minimal code; refactor.
- **`superpowers:systematic-debugging`:** on any failure, reproduce, read the full error, form one hypothesis at a time, check it with evidence, fix the root cause, add a regression test. No guess-and-patch.
- **`superpowers:requesting-code-review` / `receiving-code-review`:** request review with the DoD checklist; when receiving, verify each comment technically before changing code.
- **`superpowers:verification-before-completion`:** before saying "done", run lint, typecheck, tests, e2e and build in the same session and quote the results.

## Evidence required before DONE

Paste into the PR and summarise in PROGRESS "Verified evidence":
- Command outputs (pass counts) for lint, typecheck, unit/component, API, e2e, build.
- Screenshots: each state at phone and desktop width next to the reference image path.
- AC checklist with each item ticked and how it was verified.
- For AC12: measured delivery time.
