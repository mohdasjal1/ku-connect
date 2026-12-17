# Screen inventory

> 23 screens are designed and **Approved** (desktop + phone, every drawn state). 2 required screens have **no approved design** (S24, S25). Each screen has a full specification in [`screen-specs/`](screen-specs/). Visual references: [`screens/`](screens/) (index: [`DESIGN_INDEX.md`](DESIGN_INDEX.md)).

## Screens

| ID | Screen (spec) | Spec page | Route (Rec.) | Roles | States | Requirements | Tasks |
|---|---|---|---|---|---|---|---|
| S01 | [Landing](screen-specs/S01-landing.md) | P1 | `/` | Visitor (all roles can view) | 1 | FR-001 | T-04 |
| S02 | [Log in](screen-specs/S02-login.md) | P3 | `/login` | Visitor | 4 | FR-005, FR-006 | T-03 |
| S03 | [Sign up (3 steps)](screen-specs/S03-signup.md) | P2 | `/signup` | Visitor | 7 | FR-002, FR-003, FR-004 | T-03 |
| S04 | [Forgot password](screen-specs/S04-forgot-password.md) | P4 | `/forgot-password` | Visitor | 3 | FR-007 | T-03 |
| S05 | [Home](screen-specs/S05-home.md) | P5 | `/home` | Student | 3 | FR-033 | T-13 |
| S06 | [My batch: wall](screen-specs/S06-batch-wall.md) | P6 | `/batch` | Student (own batch); Admin read-only (Q-06d) | 4 | FR-008, FR-009, FR-022, FR-024 | T-06 (API T-05) |
| S07 | [My batch: batchmates](screen-specs/S07-batchmates.md) | P7 | `/batch/members` | Student | 2 | FR-010, FR-015 | T-07 |
| S08 | [Post detail](screen-specs/S08-post-detail.md) | P8 | `/posts/[id]` | Student with wall access; Admin read | 4 | FR-020…FR-025 | T-06 (API T-05) |
| S09 | [New / edit post](screen-specs/S09-new-post.md) | P9 | `/posts/new, /posts/[id]/edit` | Student | 3 | FR-020 | T-06 (API T-05) |
| S10 | [Walls (general and department)](screen-specs/S10-walls.md) | P10, P11 | `/walls, /walls/department` | Student; Admin read-all | 5 | FR-019, FR-024 | T-06 (API T-05) |
| S11 | [Messages (Chats / Requests)](screen-specs/S11-messages.md) | P13, P14 | `/messages, /messages/requests` | Student | 4 | FR-012 | T-09 (API T-08) |
| S12 | [Chat](screen-specs/S12-chat.md) | P15 | `/messages/[conversationId]` | Participants | 5 | FR-011…FR-017 | T-09 (API T-08) |
| S13 | [Discover](screen-specs/S13-discover.md) | P12 | `/discover` | Student | 7 | FR-018, FR-011, FR-016 | T-07 (requests T-08/T-09) |
| S14 | [Trip planner](screen-specs/S14-trip-planner.md) | P16 | `/trip` | Visitor, Student, Admin | 7 | FR-026…FR-031 | T-12 (engine T-11, data T-10) |
| S15 | [First things first: index](screen-specs/S15-guide-index.md) | P17 | `/guide` | All | 2 | FR-032 | T-17 |
| S16 | [First things first: page](screen-specs/S16-guide-page.md) | P18 | `/guide/[slug]` | All | 2 | FR-032 | T-17 |
| S17 | [Profile and settings](screen-specs/S17-profile.md) | P19 | `/profile` | Student | 5 | FR-034 | T-14 |
| S18 | [More](screen-specs/S18-more.md) | P20 | `/more` | Student | 1 | FR-038 | T-04 |
| S19 | [Coming soon (shared)](screen-specs/S19-coming-soon.md) | P21 | `/soon/[feature]` | Student | 1 | FR-038 | T-04 |
| S20 | [Admin: users](screen-specs/S20-admin-users.md) | P22 | `/admin/users` | Admin | 4 | FR-035, FR-004 | T-15 |
| S21 | [Admin: reports](screen-specs/S21-admin-reports.md) | P23 | `/admin/reports` | Admin | 3 | FR-036 | T-16 |
| S22 | [Admin: First things first editor](screen-specs/S22-admin-guide.md) | P24 | `/admin/guide` | Admin | 3 | FR-037 | T-17 |
| S23 | [Errors (404, server error, offline)](screen-specs/S23-errors.md) | P25 | `not-found / error boundary / offline banner` | All | 3 | FR-039 | T-04 |
| S24 | [Set new password](screen-specs/S24-set-new-password.md) **(no design)** | after P4 | `/reset-password` | Visitor | — | FR-007 | T-03 |
| S25 | [You don't have access](screen-specs/S25-no-access.md) **(no design)** | AC4, AC24 | in place | Student, Admin | — | FR-019, FR-035 | T-04 |

States = number of drawn states per device (desktop and phone have the same states).

## Traceability matrix

Requirement → Flow → Screen → Component → Task → AC. Flows J1–J7 are in [`../docs/USER_FLOWS.md`](../docs/USER_FLOWS.md); components in [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md); tasks in [`../ROADMAP.md`](../ROADMAP.md).

| Requirement | Flow | Screen | Main components | Task | AC |
|---|---|---|---|---|---|
| FR-001 Landing | J1, J5 | S01 | Navigation, Button, previews | T-04 | AC25 |
| FR-002 Signup 3 steps | J1 | S03 | Stepper, Field, BatchStamp | T-03 | AC1 |
| FR-003 Signup validation | J1 | S03 | Field (error), `kc-drop` | T-03 | AC2 |
| FR-004 Voucher private | J1, J6 | S03, S20 | `kc-drop`, DataTable | T-02, T-03, T-15 | AC16 |
| FR-005 Login / banned | — | S02 | Field, Button, notice | T-03 | AC22 |
| FR-006 Demo accounts | — | S02 | Identity, Button | T-03 | AC3 |
| FR-007 Password reset | — | S04, S24 | Field, Button | T-03 | — |
| FR-008 Batch membership | J1 | S06 | BatchStamp | T-02, T-06 | — |
| FR-009 Batch wall | J1 | S06, S08, S09 | PostCard, StateBlock | T-05, T-06 | AC5, AC6 |
| FR-010 Batchmates | J1 | S07 | Identity + action | T-07 | AC14 |
| FR-011 Request (one message) | J1, J2 | S12, S13 | ComposerBar, Dialog | T-08, T-09 | AC10 |
| FR-012 Inbox / accept / decline / block | J1, J2, J7 | S11, S12 | Tabs, `kc-request` | T-08, T-09 | AC11 |
| FR-013 Live chat | J1 | S12 | MessageBubble | T-08, T-09 | AC12 |
| FR-014 Decline cooldown | J2 | S12, S13, S07 | Button (disabled) | T-08, T-09 | AC13 |
| FR-015 Block | J7 | S12, S13, S07, S17 | Dialog | T-07, T-08, T-09, T-14 | AC14 |
| FR-016 Daily limit | J2 | S13 | notice | T-08 | AC15 |
| FR-017 Mutual requests | — (edge case §12) | S12 | — | T-08 | — |
| FR-018 Discover | J2 | S13 | SearchInput, FilterSelect, Identity | T-07 | AC14 |
| FR-019 Wall scopes / no access | J3 | S10, S06, S25 | SegmentedSwitch, StateBlock | T-05, T-06 | AC4 |
| FR-020 Post create/edit/delete | J3 | S09, S08 | Field, Menu, Dialog | T-05, T-06 | AC5 |
| FR-021 Two reply levels | J3 | S08 | PostCard (thread) | T-05, T-06 | AC6 |
| FR-022 Upvotes | J3 | S06, S08, S10 | `kc-vote` | T-05, T-06 | AC7 |
| FR-023 Accept + points | J3 | S08 | `kc-accepted` | T-05, T-06 | AC8 |
| FR-024 Sort + search | J3 | S10, S06 | SearchInput, SegmentedSwitch | T-05, T-06 | AC9 |
| FR-025 Report | J6 | S08, S21 | Menu | T-05, T-06, T-16 | AC23 |
| FR-026 Trip input | J4, J5 | S14 | Field, SegmentedSwitch, MapPanel | T-12 | AC18 |
| FR-027 Trip options | J4 | S14 | TripOptionCard, RouteLeg | T-10, T-11, T-12 | AC18 |
| FR-028 Leg sources | J4 | S14 | RouteLeg (`kc-leg-src`, `kc-stale`) | T-11, T-12 | AC19 |
| FR-029 Not covered | J5 | S14 | notice | T-11, T-12 | AC20 |
| FR-030 Visitor planner | J5 | S14 | Button | T-12 | AC21 |
| FR-031 Saved home private | J4 | S14, S05, S17 | TripOptionCard | T-12, T-13, T-14 | AC16 |
| FR-032 Guide read | — | S15, S16 | Card | T-17 | — |
| FR-033 Home | J4 | S05 | PostCard, TripOptionCard | T-13 | — |
| FR-034 Profile | — | S17 | Field, Dialog | T-14 | — |
| FR-035 Admin users | J6 | S20, S25 | DataTable, Dialog | T-15 | AC22, AC24 |
| FR-036 Admin reports | J6 | S21 | Card, Button | T-16 | AC23 |
| FR-037 Admin guide editor | — | S22 | MarkdownEditor | T-17 | AC24 |
| FR-038 Navigation / coming soon | all | S18, S19, all | Navigation, ComingSoonCard | T-04 | AC25 |
| FR-039 Error pages | — | S23 | StateBlock | T-04 | AC25 |
| FR-040 Visibility rule | all | all | Identity | T-18 | AC16 |
| FR-041 Removed user | J6 | S06, S08, S10 | Identity | T-05, T-15 | AC22 |
| NFR-001 Responsive | all | all | Navigation | T-04, T-19 | AC26 |
| NFR-004 RLS | J1 | S12 | — | T-02, T-18 | AC17 |
