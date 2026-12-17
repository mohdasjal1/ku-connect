# S25 · You don't have access (NO APPROVED DESIGN)

| | |
|---|---|
| Screen ID | S25 (required by AC4 and AC24) |
| Status | **No drawn design; layout approved** (Q-06b, D-019): StateBlock with lock icon in a green-soft circle, title "You don't have access", one line, button "Go to Home", inside the normal app shell. Do not invent new visual language. |
| Roles | Any signed-in user opening a page they may not see |
| Route | Rendered in place by guarded pages (e.g. `/walls/department/[otherId]`, `/admin/*` for students) |
| Requirements | FR-019, FR-035 |
| Tasks | T-04 (component), T-06 and T-15 (usage) |

## Recommended layout (Recommendation)
Inside the normal app shell, centred StateBlock like [S23](S23-errors.md) ([reference](../screens/S23-errors/desktop--01-not-found-404.png)) without the big number: lock-style icon in a `green-soft` circle, title **"You don't have access"** (exact copy from AC4), line "This wall is only for students of that department." (or "Admin pages are only for the KU Connect admin."), primary "Go to Home".

## Behaviour
- Server returns `403 NO_ACCESS`; the page renders this state. HTTP status of the page: 403 (Recommendation).
- Never leak the content or even the post titles of the protected page.

## Acceptance criteria
- [ ] Student opening another department's wall URL sees "You don't have access" (AC4).
- [ ] Student opening `/admin/users` sees it; admin does not (AC24).
