# S24 · Set new password (NO APPROVED DESIGN)

| | |
|---|---|
| Screen ID | S24 (follows spec P4 "Forgot password") |
| Status | **Pending design** (OPEN_QUESTIONS Q-06a). Build from existing components; do not invent new visual language. |
| Roles | Visitor holding a Supabase recovery link |
| Route | `/reset-password` (Recommendation) |
| Requirements | FR-007 |
| Tasks | T-03 |

## Purpose
Let a student who opened the reset email choose a new password.

## Recommended layout (Recommendation)
Same auth card layout as [S04](S04-forgot-password.md) ([reference](../screens/S04-forgot-password/desktop--01-default.png)): title "Set a new password", one line "Use at least 8 characters.", fields "New password" and "Confirm new password", primary "Save new password". Success: notice "Password changed. Log in with your new password." + button "Log in".

## Validation
At least 8 characters; both fields match ("Passwords don't match."). Expired/invalid link: error notice "This link has expired. Request a new one." with link to S04.

## Backend
Supabase recovery session (`exchangeCodeForSession` / `verifyOtp` per current `@supabase/ssr` guide), then `updateUser({ password })` server-side via `POST /api/auth/reset-password` (Proposed).

## Acceptance criteria
- [ ] Valid link → new password saved → can log in with it.
- [ ] Expired link shows the error state.
- [ ] Usable at 360 px; keyboard and screen-reader friendly.
