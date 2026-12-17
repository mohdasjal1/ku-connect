# User roles and permissions

> Source: [`SPEC.md`](SPEC.md) §7. **Approved** unless labelled.

## Roles

| Role | Who | How they get it |
|---|---|---|
| Visitor | Anyone not signed in | Default |
| Student | Anyone who completes signup | Immediately on signup (no approval in Phase 1) |
| Admin | One team member | Set in the database (`User.role = 'ADMIN'`) |

Banned students are Students with `banned = true`; they cannot log in (BR-015).

## Permission matrix

| Action | Visitor | Student | Admin |
|---|---|---|---|
| View landing page | Yes | Yes | Yes |
| Use trip planner | Yes (picks a department) | Yes (defaults to own department) | Yes |
| Save home / trip (Recommendation for the admin column; spec covers visitor/student via F7) | No (prompt to sign up) | Own only | Own only |
| Read First things first | Yes | Yes | Yes |
| See any student's name, department, batch | No | Yes | Yes |
| Read/post/reply/upvote on own batch wall | No | Yes | Yes (read all) |
| Read/post/reply/upvote on own department wall | No | Yes | Yes (read all) |
| Read/post/reply/upvote on other departments' walls | No | No | Read only |
| Read/post/reply/upvote on general wall | No | Yes | Yes |
| Send message requests, chat after acceptance | No | Yes | Yes |
| Block a user | No | Yes | Yes |
| Report a post or reply | No | Yes | n/a |
| Read private messages of others | No | No | **No** |
| See a student's email, fee voucher, home location | No | Own only | Yes (**not** home location) |
| Ban / unban users | No | No | Yes |
| Remove reported posts and replies | No | Own content only (delete) | Yes |
| Edit First things first | No | No | Yes |
| Open admin pages | No | No | Yes |

## Route access (Recommendation, derived from the matrix)

| Route group | Visitor | Student | Admin | On denial |
|---|---|---|---|---|
| `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password` | Yes | Redirect to `/home` | Redirect to `/admin/users` | — |
| `/trip`, `/guide`, `/guide/[slug]` | Yes | Yes | Yes | — |
| `/home`, `/batch`, `/batch/members`, `/walls/*`, `/posts/*`, `/messages/*`, `/discover`, `/profile`, `/more`, `/soon/[feature]` | No | Yes | Yes | Redirect to `/login?next=…` |
| `/walls/department/[id]` for another department | No | **No** | Read only | Show "You don't have access" (AC4) |
| `/admin/*` | No | No | Yes | Show "You don't have access" (AC24) |

Route paths are a **Recommendation** (see [`ARCHITECTURE.md`](ARCHITECTURE.md#4-routes-recommendation)). Final paths must be recorded in DECISIONS.md once the repo exists.

## Visibility rule (applies everywhere)

Other students see only a student's **name, department and batch** (batch = program plus intake year, e.g. "BSCS 2027"). No photo, bio, email, phone or home location is shown to any other student, anywhere. Points appear next to the name on walls only.

## Enforcement

- Every permission is checked **server-side** in the API route (Hybrid C). Hiding a button in the UI is a convenience, never the control.
- Database policies (Supabase RLS) deny all direct browser writes and all direct reads except `Message` rows of the user's own conversations.
- See [`../development/TESTING_GUIDE.md`](../development/TESTING_GUIDE.md#auth-and-permissions) for the permission test list.
