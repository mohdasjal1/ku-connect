# Changelog

All notable changes to this project and its documentation. Newest first. Format: date, area, change, reference (task / decision / PR).

## 2026-12-17 — Handoff package v1.1

- Project owner accepted the recommended defaults for the 8 High open questions (Q-01, Q-03, Q-06b, Q-07, Q-08, Q-10, Q-11, Q-26); recorded as D-019. Blocker B-2 cleared. Updated OPEN_QUESTIONS, DECISIONS, PROGRESS, ARCHITECTURE, API_CONTRACTS, INTEGRATION_GUIDE, COMPONENT_LIBRARY, S25 spec, assets README and T-12.

## 2026-12-17 — Handoff package v1.0

- Created the developer handoff package from the approved spec v1.0, design system and 23 approved screens.
- Exported 166 full-page PNG references (desktop 1280 px and phone 390 px at 2×, every drawn state) by rendering the approved prototypes in headless Chrome.
- Saved the 46 approved prototype boards (HTML), canvas metadata and generator scripts as reference sources.
- Added design tokens JSON, design-system copy, 21 SVG icons, wordmark reference and font licences.
- Added docs (requirements FR-001…FR-041, NFRs, business rules BR-001…BR-026, roles, flows, architecture, proposed API and database, decisions, 25 open questions), development guides and tasks T-00…T-20.
- Recorded design contradictions and gaps without changing approved designs (see docs/OPEN_QUESTIONS.md).
- Independent review (36 findings) applied: bootstrap steps for a non-empty repo, demo-admin risk (Q-26), snake_case DB naming for Realtime/RLS (Q-31), copy mismatches (Q-27, Q-28, Q-29), re-request handling (Q-30), IN REVIEW vs DONE, per-developer session handoff, priorities aligned (T-13, T-14, T-19 → P0), phase names, dependency fixes, dated schedule removed.
- No production code. No endpoints, database or deployment exist.
