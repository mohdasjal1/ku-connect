# T-01 · Design tokens and base UI components

> **For agentic workers:** use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to work through this task, `superpowers:test-driven-development` for each behaviour, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before marking done. Steps use checkboxes.

| | |
|---|---|
| Status | NOT STARTED (source of truth: [`../PROGRESS.md`](../PROGRESS.md)) |
| Phase | Phase A Foundation |
| Priority | P0 |
| Complexity | M (S ≤ ½ day, M ≈ 1 day, L ≥ 1½ days for one person; estimate, not a deadline) |
| Depends on | T-00 |
| Parallel / sequential | Parallel with T-02 |
| Suggested owner | Frontend member (suggestion only; the team assigns) |
| Screens | All (component previews in design/design-system/components/*/preview.html) |

## Objective
Turn the approved tokens and the design-system components into reusable code so screens are assembled, not restyled.

## Scope
CSS variables named exactly as tokens; Tailwind theme mapping (colors, spacing, radius, shadows, `desk: 960px` screen); fonts via next/font; approved design-system components (9): Button, Field, Identity, BatchStamp (+ markers), PostCard (presentational), RouteLeg, MessageBubble, Navigation shells (top bar, tab bar, sidebar, admin sidebar), StateBlock; Recommendation components seen in approved screens (4): Dialog, Toast, SegmentedSwitch, Tabs. `design-system/components/Cover` is the design-system cover page, not an app component: ignore it; a dev-only `/dev/components` gallery (Rec.).

## Prerequisites
- Dependencies above are DONE (or their contract is mocked and the mock is labelled `MOCK`).
- Read [`../CLAUDE.md`](../CLAUDE.md), then the docs below. Check [`../docs/OPEN_QUESTIONS.md`](../docs/OPEN_QUESTIONS.md) for items this task touches.

## Docs to read
design/DESIGN_SYSTEM.md, design/DESIGN_TOKENS.json, design/COMPONENT_LIBRARY.md (paths relative to the repository root).

## Design references
See the screen specs in [`../design/screen-specs/`](../design/screen-specs/) for the screens listed above; each links its desktop and phone PNGs and prototype.

## Likely files (verify against the real repo first)
`src/styles/tokens.css`, Tailwind config, `src/components/ui/*`, `src/app/(dev)/components/page.tsx`.
These paths follow the proposed layout in `docs/ARCHITECTURE.md`. If the repository uses a different structure, follow the repository and note the difference in DECISIONS.md.

## Steps
- [ ] **Step 1:** Decide: Tailwind classes mapped to tokens vs importing `design-system/components/bundle.css`; record in DECISIONS.md.
- [ ] **Step 2:** Write a test asserting tokens.css values equal DESIGN_TOKENS.json (prevents drift).
- [ ] **Step 3:** Implement tokens and Tailwind mapping; load fonts.
- [ ] **Step 4:** Implement each component with all states from COMPONENT_LIBRARY.md; one component test per component (render, states, a11y role).
- [ ] **Step 5:** Build the gallery page and compare side by side with each `preview.html`.
- [ ] **Step 6:** Run axe on the gallery (no serious/critical violations).
- [ ] **Step 7:** Run lint, typecheck, tests and build; paste the output summary in the PR and in PROGRESS.md.
- [ ] **Step 8:** Update PROGRESS.md, ROADMAP.md status, DECISIONS.md (if any decision), API_CONTRACTS.md (if any contract confirmed or changed). Commit on the task branch; open a PR (do not merge without review).

## Acceptance criteria
- [ ] Every token in DESIGN_TOKENS.json available as CSS variable and Tailwind utility.
- [ ] All listed components render every documented state.
- [ ] Gallery visually matches design-system previews (screenshots attached to PR).
- [ ] Focus ring, 44 px targets, reduced-motion respected.

## Tests
Component tests per component; token drift test; axe check on gallery. See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md).

## Definition of done
All items in [`../development/DEFINITION_OF_DONE.md`](../development/DEFINITION_OF_DONE.md), with evidence.

## Out of scope
Feature data fetching; page layouts beyond shells.
