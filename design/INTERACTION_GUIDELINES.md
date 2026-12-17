# Interaction guidelines

> **Approved** items come from the design system (motion, states, buttons, copy). Items marked **Recommendation** fill gaps the design did not specify.

## Feedback and states

| Situation | Pattern | Source |
|---|---|---|
| Page/list loading | Skeleton lines shaped like the content (`kc-skel`), never a spinner alone | Approved |
| Empty list | StateBlock: icon in green-soft circle, title, one line, one action | Approved |
| Load error | `kc-notice-error` with "Try again" | Approved |
| Success | `kc-notice-ok` or toast that disappears after 4 s | Approved |
| Button busy | Keep width, label becomes "…ing…" ("Posting…", "Logging in…", "Sending…"), `disabled` | Approved |
| Destructive (Block, Delete, Ban, Remove) | Danger button opens a confirmation dialog that names the consequence | Approved |
| Form errors | Inline under the field in brick, replacing help text; focus first invalid field on submit | Approved / Rec. |

## Optimistic updates (Recommendation)

- **Votes:** toggle instantly, roll back with a toast on error.
- **Chat messages:** show the bubble immediately with a client id; on failure mark failed ("Not sent, tap to retry"); retry resends with the same client id (server dedupes).
- **Posts:** navigate to the new post after the server confirms (no optimistic post).

## Motion (Approved)

150 ms ease-out on hover/press; 200 ms for sheets and dialogs; nothing animates by itself; everything off under `prefers-reduced-motion`.

## Keyboard and focus

- Tab order follows visual order. Focus ring: 2 px paper gap + 2 px green.
- Dialogs trap focus, close on Esc, return focus to the trigger.
- Segmented switches and tabs: arrow keys move selection (`role="tablist"` or `radiogroup`).
- Chat composer: Enter sends, Shift+Enter new line (Recommendation); send button always available for touch.
- Menus (⋯): `aria-haspopup="menu"`, arrow-key navigation.

## Real-time and refresh

- Chat: Realtime inserts appended live (≤ 3 s). Scroll to bottom only if the user is already near the bottom; otherwise show a "New messages" pill (Recommendation).
- Walls: no live updates; new posts appear on refresh (AC5). Author sees own post immediately.
- Messages badge: refresh on navigation and every 60 s while visible (Recommendation; a Realtime subscription to Conversation is not allowed by the RLS rule).

## Copy rules

Sentence case; verbs on buttons; no exclamation marks; no emoji in UI chrome; people as "Name · Department · Batch"; trust labels on every transport leg. Use the exact copy in the approved screens and spec (see each screen spec). When spec and prototype copy differ, see OPEN_QUESTIONS.

## Time display (Recommendation)

Relative times in lists ("2m", "1h", "Yesterday", "Mon"); dates as "3 Dec 2026"; timezone Asia/Karachi.
