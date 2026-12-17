# Definition of done

A task is **DONE** only when **every** item below is true and evidence is recorded in the PR and in `PROGRESS.md`. A screen that *looks* finished is **not** done.

## Functionality
- [ ] All acceptance criteria of the task are met, each verified (test or recorded manual check).
- [ ] Related spec AC (AC1–AC26) for the touched flows pass.
- [ ] Business rules enforced **server-side**; UI checks only mirror them.
- [ ] Works for each relevant role: visitor, student, admin, banned.

## Design
- [ ] Matches the approved references (desktop and phone) for every drawn state; deviations listed with a reason or open-question ID.
- [ ] Loading, empty, error and success states implemented.
- [ ] Uses design tokens and shared components; no hard-coded colours or ad-hoc components.
- [ ] Copy follows the screen spec and content rules.

## Quality
- [ ] Lint passes. Typecheck passes. Build passes.
- [ ] Unit, component, API and e2e tests added for new behaviour and passing.
- [ ] No console errors or warnings in the browser for the flow.
- [ ] Responsive at 360 px and desktop (AC26).
- [ ] Accessibility: keyboard path works, focus visible, labels present, axe has no serious/critical issues.
- [ ] Performance: no obvious N+1 queries; lists paginated.

## Security and privacy
- [ ] No secrets or credentials in code, tests, logs or commits.
- [ ] No other user's email, voucher or home location in any response (AC16).
- [ ] New tables have RLS enabled with no browser write policies (AC17).
- [ ] No mock data left in production paths (`MOCK` grep clean, except test fixtures).

## Process
- [ ] Code reviewed and approved by a teammate (or a review agent plus human sign-off).
- [ ] Docs updated: PROGRESS (status + evidence), ROADMAP status, DECISIONS (if any), API_CONTRACTS (confirmed contracts), COMPONENT_LIBRARY (new components), CHANGELOG.
- [ ] No unrelated changes in the diff.
- [ ] Merged to `main` by an authorised human, CI green after merge.
