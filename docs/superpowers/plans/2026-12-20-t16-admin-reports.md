# T-16 Admin reports queue: plan

Design: [`../specs/2026-12-20-t16-admin-reports-design.md`](../specs/2026-12-20-t16-admin-reports-design.md). Branch `feat/T-16-admin-reports` from `main` `0807724`. One commit per task; every behaviour test-first.

- [ ] **Task 1: pure rules.** `report-rules.ts`: `excerptOf`, `groupReports` (per target: count, last report, open/resolved status), ordering for each tab. Unit tests first.
- [ ] **Task 2: API.** Query/path schemas; `reports.ts` service: `listReports`, `removeContent`, `dismissReports`; three routes behind `requireAdmin`. API tests first (`tests/api/admin-reports.test.ts`): AC24 on all three routes, queue shape and privacy, grouping and counts, remove hides the item from wall, post detail and replies for everyone (AC23), reports marked REMOVED (children and post replies too), points taken back, accepted reply cleared, idempotence, dismiss, re-report after dismiss, 404s.
- [ ] **Task 3: S21 screen.** `AdminReports.tsx` with tabs (SegmentedSwitch), cards, loading/empty/error, remove/dismiss with toast and per-card error; `?user=` deep link on S20. Component tests first.
- [ ] **Task 4: e2e.** `tests/e2e/admin.spec.ts`: J6 remove part (student reports, admin removes, student no longer sees it), dismiss, axe on S21, phone and desktop.
- [ ] **Task 5: verify and docs.** lint, typecheck, unit, `test:api`, e2e, build; visual check at 390 and 1280 against the references; PROGRESS, ROADMAP, DECISIONS (D-225), API_CONTRACTS §7, CHANGELOG, COMPONENT_LIBRARY if a component is added, T-15 row fixed to DONE (PR #6 merged).
