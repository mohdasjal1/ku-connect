# Tasks

One file per task. Status lives in [`../PROGRESS.md`](../PROGRESS.md) (single source); the ROADMAP shows the plan. Task IDs never change; if a task is split, add suffixes (T-06a, T-06b).

| Task | Title | Phase | Priority | Depends on | Status |
|---|---|---|---|---|---|
| [T-00](T-00-bootstrap-repository-and-tooling.md) | Bootstrap repository and tooling | Phase A Foundation | P0 | — | NOT STARTED |
| [T-01](T-01-design-tokens-and-base-ui-components.md) | Design tokens and base UI components | Phase A Foundation | P0 | T-00 | NOT STARTED |
| [T-02](T-02-database-schema-rls-policies-and-seed.md) | Database schema, RLS policies and seed | Phase A Foundation | P0 | T-00 | NOT STARTED |
| [T-03](T-03-auth-signup-login-demo-accounts-password.md) | Auth: signup, login, demo accounts, password reset | Phase A Foundation | P0 | T-01, T-02 | NOT STARTED |
| [T-04](T-04-app-shell-navigation-more-coming-soon-errors.md) | App shell, navigation, More, coming soon, errors, no-access | Phase A Foundation | P0 | T-01 (public pages); T-03 (signed-in shell) | NOT STARTED |
| [T-05](T-05-walls-api-posts-replies-votes-accept-points.md) | Walls API: posts, replies, votes, accept, points, search, report | Phase B Features | P0 | T-02, T-03 | NOT STARTED |
| [T-06](T-06-walls-ui-batch-wall-walls-post-detail-new.md) | Walls UI: batch wall, walls, post detail, new/edit post | Phase B Features | P0 | T-04, T-05 (or mocks of its contract) | NOT STARTED |
| [T-07](T-07-people-batchmates-list-and-discover.md) | People: batchmates list and Discover | Phase B Features | P0 | T-02, T-03, T-04; T-08 contract for the `relation` field (mock until T-08 is DONE) | NOT STARTED |
| [T-08](T-08-messaging-api-requests-accept-decline-block.md) | Messaging API: requests, accept, decline, block, limits | Phase B Features | P0 | T-02, T-03 | NOT STARTED |
| [T-09](T-09-messaging-ui-and-realtime-chat.md) | Messaging UI and Realtime chat | Phase B Features | P0 | T-04, T-08 | NOT STARTED |
| [T-10](T-10-trip-planner-data-research-and-seed.md) | Trip planner data research and seed | Phase B Features | P0 | T-02 (schema) | NOT STARTED |
| [T-11](T-11-trip-planner-engine-api.md) | Trip planner engine API | Phase B Features | P0 | T-02; real data from T-10 for final verification | NOT STARTED |
| [T-12](T-12-trip-planner-ui-map-and-saved-home.md) | Trip planner UI, map and saved home | Phase B Features | P0 | T-04, T-11 (or mocks), Q-10 decision | NOT STARTED |
| [T-13](T-13-home-dashboard.md) | Home dashboard | Phase B Features | P0 | T-06, T-09, T-12 (APIs T-05, T-08, T-11) | NOT STARTED |
| [T-14](T-14-profile-and-settings.md) | Profile and settings | Phase B Features | P0 | T-03, T-08 (blocks), T-11 (saved home) | NOT STARTED |
| [T-15](T-15-admin-users-voucher-view-ban-unban.md) | Admin: users, voucher view, ban/unban | Phase B Features | P0 | T-03, T-04 | NOT STARTED |
| [T-16](T-16-admin-reports-queue.md) | Admin: reports queue | Phase B Features | P0 | T-05, T-15 (admin shell) | NOT STARTED |
| [T-17](T-17-first-things-first-guide-pages-and-admin.md) | First things first: guide pages and admin editor | Phase C If time allows | P2 | T-04, T-15 (admin shell) | NOT STARTED |
| [T-18](T-18-privacy-and-security-verification.md) | Privacy and security verification | Phase D Hardening | P0 | T-05, T-08, T-11, T-15 | NOT STARTED |
| [T-19](T-19-responsive-accessibility-and-visual-qa.md) | Responsive, accessibility and visual QA | Phase D Hardening | P0 | All UI tasks | NOT STARTED |
| [T-20](T-20-deploy-and-demo-readiness.md) | Deploy and demo readiness | Phase D Hardening | P0 | T-18, T-19 (and all P0 features) | NOT STARTED |

Template for new tasks: copy any task file and keep every heading.
