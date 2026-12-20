# T-16 Admin reports queue: design

Date: 2026-12-20. Task: [`tasks/T-16-admin-reports-queue.md`](../../../tasks/T-16-admin-reports-queue.md). Screen: S21. Rules: FR-036, BR-014, AC23, AC24, Q-01, Q-13.
The user asked the agent to decide the open questions itself ("just do what's best"). The calls below are recorded as D-225.

## What the admin gets

`/admin/reports` (S21): tabs **Open · N** and **Resolved**. One card per reported post or reply: type pill (Post/Reply), wall + age, "N reports" pill, author Identity, excerpt, and the actions **Remove content** (danger), **Dismiss**, **View author**. Resolved cards show "Removed" or "Dismissed" instead of the actions. States: loading skeleton, error notice with retry, empty ("No reports waiting"), success toast.

## Decisions

1. **No reasons (Q-01, approved).** The prototype's "Reasons given: …" line is not built; the Report row has no reason.
2. **API shape** (API_CONTRACTS §7, extended and marked Confirmed):
   `GET /api/admin/reports?status=open|resolved` → `{ items: ReportItem[], openCount }`. A `ReportItem` is
   `{ targetType, targetId, postId, wall: { scope, id, name }, excerpt, author: { id, name, department, batch, status }, count, createdAt, lastReportedAt, status: "open" | "removed" | "dismissed" }`.
   `postId` is the post itself or the reply's post. `excerpt` is the post title (and the start of its body) or the reply body, cut to 280 characters. `createdAt` is the content's age (the "2h" in the card); `lastReportedAt` orders the list. The author is admin-only data: the real name even if banned (the admin needs it), never email/voucher/home here.
   - Open: targets with at least one OPEN report; `count` = OPEN reports; most reports first, then most recent report.
   - Resolved: targets with reports but none OPEN; `count` = all their reports; `status` = removed if the content was removed, else dismissed; most recent report first.
   - At most 50 items per tab (no paging: one admin, a small app). `openCount` feeds the "Open · N" tab label on both tabs.
3. **Remove** `POST /api/admin/reports/{post|reply}/{id}/remove` → 204. In one transaction under the post lock (same lock as every points write, D-218):
   - sets `removedAt` (soft delete: hidden from walls, search, post detail and home for everyone, the author included; the row stays for the record);
   - a removed reply also removes its child replies; a removed post hides all its replies through the post;
   - takes back the points the hidden content earned, exactly like an author delete (D-218): upvotes, and the +10 if it held the accepted answer; a removed accepted reply is no longer the accepted answer (`acceptedReplyId` cleared), so the question reads as unanswered;
   - marks every OPEN report on the hidden content REMOVED (the reply's children, or all replies of a removed post, too);
   - records a `ModerationAction` (`REMOVE_POST` / `REMOVE_REPLY`).
   Idempotent: removing again changes nothing and records nothing. It works whether or not the item has open reports. Unknown or malformed id → 404.
4. **Dismiss** `POST /api/admin/reports/{post|reply}/{id}/dismiss` → 204: OPEN reports on the item become DISMISSED; one `DISMISS_REPORT` action when anything changed. The content stays. The same students can't report it again (Q-13, D-220); a new reporter puts it back in Open with a count of the new reports only.
5. **Content the author deleted** disappears from the queue by itself: its reports cascade with it (spec edge "auto-resolve").
6. **View author** links to `/admin/users?user={id}`; S20 opens that user's detail on load.
7. **Toast copy.** The phone reference says "Reply removed. The author sees it as removed." The API hides removed content from everyone, the author included (AC23 "disappears for everyone"), so the toast says "Reply removed. It's hidden for everyone." (and "Post removed. …").
8. **Not built:** a link from the card to S08 (the admin shell has no post page; the excerpt is enough to judge); message reports (out of scope).
9. **Points shown elsewhere** stay correct because removed content's votes can no longer change (every vote re-checks `removedAt` under the lock).

## Files

- `src/features/admin/reports.ts` (service), `src/features/admin/report-rules.ts` (pure: grouping, excerpt, status), `src/features/admin/schemas.ts` (query + path), `src/features/admin/types.ts` (ReportItem).
- `src/app/api/admin/reports/route.ts`, `src/app/api/admin/reports/[targetType]/[targetId]/remove/route.ts`, `…/dismiss/route.ts`.
- `src/features/admin/ui/AdminReports.tsx` (+ test), `src/app/admin/reports/page.tsx`, CSS block "Admin reports (T-16)".
- `src/features/admin/ui/AdminUsers.tsx`: `?user=` deep link.
- Tests: unit (rules), component (AdminReports), `tests/api/admin-reports.test.ts` (AC23, AC24, idempotence, points), `tests/e2e/admin.spec.ts` (J6 remove part, axe).
