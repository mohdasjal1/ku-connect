# Component library

> **Approved** components come from the design system ([`design-system/components/`](design-system/components/), CSS in [`design-system/components/bundle.css`](design-system/components/bundle.css), prefix `kc-`, live previews in each folder's `preview.html`). Components marked **Recommendation** appear in the approved screens but have no design-system entry yet; build them from tokens and the screen references. Production code should implement these as React components (names below are a Recommendation) that use Tailwind classes mapped to tokens, or the `kc-` CSS directly. Pick one approach in T-01 and record it in DECISIONS.md.

States legend: D default · H hover · F focus · A active/pressed · Dis disabled · L loading · E error · S success · Sel selected.

## Approved design-system components

| Component (React name) | CSS classes | Variants | States | Rules | Used in |
|---|---|---|---|---|---|
| `Button` | `kc-btn`, `kc-btn-primary`, `kc-btn-ghost`, `kc-btn-danger`, `kc-btn-sm`, `kc-btn-block` | primary, outlined (default), ghost, danger; sizes default 44 px, sm 36 px (desktop only); block | D H (green-deep) F A Dis L ("Sending…", width kept, `disabled`) | One primary per view; verb labels; danger always opens a confirmation | All |
| `Field` | `kc-field` (`is-error`), `kc-label`, `kc-input`, `kc-help`, `kc-drop` | text, email, password, select, textarea, file drop | D F E (brick text replaces help, thicker border) Dis | Label above input; error says how to fix | S02 S03 S04 S09 S14 S17 S22 |
| `Identity` | `kc-id`, `kc-initials`, `kc-id-name`, `kc-id-sub` | default; with trailing Message button; with points | D | Only name · department · batch (BR-003); points only on walls | Lists, posts, chat header |
| `BatchStamp` | `kc-stamp` | — | D | Only My batch header and signup success | S06 S07 S03 |
| Markers | `kc-new`, `kc-count`, `kc-tag`, `kc-soon` | NEW label, unread count pill, tag chip, "Soon" chip | D | `highlight` for new/unread | Nav, posts, More |
| `PostCard` | `kc-card`, `kc-post`, `kc-vote`, `kc-q`, `kc-post-foot`, `kc-accepted`, `kc-accepted-label` | post, question, answered, accepted reply | D H(card link) F; vote: D Sel(voted) Dis(own: count only) | Title required, body 4-line clamp in feeds; overflow ⋯ menu Edit/Delete (own) or Report | S05 S06 S08 S10 |
| `RouteLeg` | `kc-legs`, `kc-leg`, `kc-plate` + `-point`/`-bus`/`-chingchi`/`-walk`, `kc-leg-what`, `kc-leg-src`, `kc-leg-min`, `kc-stale` | point, bus, chingchi, walk | D; stale ("may have changed") | Source line mandatory (BR-017); plate carries mode word | S14 S05 S01 |
| `MessageBubble` | `kc-bubble`, `kc-bubble-own`, `kc-bubble-failed`, `kc-request` | others, own, failed; request banner | D E(failed + retry) | Own bubble colour: see Q-02 | S12 |
| `Navigation` | `kc-topbar`, `kc-tabbar`, `kc-tab`, `kc-sidebar`, `kc-side-link`, `kc-wordmark` | phone top bar + tab bar; desktop sidebar; admin sidebar | D H F Sel(active: green + 3 px top bar on tabs) | 5 tabs: Home, My batch, Walls, Trip, More; Messages icon with count | All app screens |
| `StateBlock` | `kc-state`, `kc-state-icon`, `kc-skel`, `kc-notice`, `kc-notice-error`, `kc-notice-ok` | empty, loading (skeleton), error (with retry), success (notice or 4 s toast) | — | Every list/screen has all four | All lists |
| Layout helpers | `kc-card`, `kc-row`, `kc-stack`, `kc-meta`, `kc-display`, `kc-thread` | — | — | — | — |

## Components seen in approved screens without a DS entry (Recommendation)

| Component | Where | Notes |
|---|---|---|
| `SegmentedSwitch` | Walls (General / Department), Trip (Home to KU / KU to home), Messages (Chats / Requests), sort (Newest / Most upvoted) | `radius-pill`, selected = green-soft or green; keyboard: arrow keys (radiogroup/tablist) |
| `Dialog` (confirm) | Block, Delete account, Ban, Delete guide page, Change program | `radius-lg`, `shadow-pop`, focus trap, Esc closes, danger action on right |
| `Menu` (overflow ⋯) | Post detail | Edit, Delete (disabled + reason when accepted answer), Report |
| `Toast` | Post created, request sent, saved | `shadow-pop`, auto-hide 4 s, `role="status"` |
| `Tabs` (page) | Batch: Wall / Batchmates | Underline style |
| `SearchInput` + `FilterSelect` | Walls, Discover, Admin users | Search icon, clear button |
| `Stepper` | Signup 3 steps | Numbered circles, ✓ for done |
| `DataTable` | Admin users | Desktop table; phone stacks rows as cards |
| `MapPanel` | Trip | Built in T-12 as `src/features/trip/ui/TripMap.tsx` (+ `TripMapLazy`, `map-layers.ts`): Leaflet + OSM tiles with attribution (Q-10, D-019); pin drop; the selected option in the `route` token (D-226): rides solid, walks dashed, white casing; circle markers for start, stops and destination with labels. |
| `TripOptionCard` | Trip, Home | Built in T-12 (`src/features/trip/ui/TripOptionCard.tsx`): "Option 1 · Fastest · 2 changes", total minutes, fare note, mode bar; selected card shows every RouteLeg, others "Show legs". |
| `AreaCombobox` | Trip | Built in T-12: "From" area search (ARIA combobox + listbox, arrow keys, Enter) with "Drop a pin"; suggestions from `/api/trip/areas?q=`. |
| `ComposerBar` | Chat | Textarea + send icon button; disabled text "Waiting for {name} to accept" |
| `Avatar initials` | Everywhere | Part of Identity; two letters on `green-soft`, `radius-pill`; never a photo |
| `ComingSoonCard` | More, Soon | Title, one line, "Soon" chip |
| `MarkdownEditor` (simple) | Admin guide | Toolbar B, H2, List, Link + textarea (Q-15, Q-21) |

## Implemented in code

Approach (D-210): tokens as CSS variables in `src/styles/tokens.css` (checked against `DESIGN_TOKENS.json` by `src/styles/tokens.test.ts`), the approved `kc-` CSS in `src/styles/components.css`, the same tokens as Tailwind utilities in `src/app/globals.css`, React wrappers in `src/components/ui/`. Fonts via `next/font`.

| React component | File | Wraps | Added in | Notes |
|---|---|---|---|---|
| `Button`, `ButtonLink` | `src/components/ui/Button.tsx` | `kc-btn*` | T-03 | `loading` + `loadingLabel` give the L state (disabled, `aria-busy`, spinner) |
| `TextField`, `SelectField` | `src/components/ui/Field.tsx` | `kc-field`, `kc-input`, `kc-help` | T-03 | `error` replaces help, sets `aria-invalid`; `labelAction` (e.g. "Forgot password?"); `type="password"` adds the show/hide eye (T-19) |
| `Notice` | `src/components/ui/Notice.tsx` | `kc-notice*` | T-03 | error = `role="alert"`, info/ok = `role="status"`; icon per tone |
| `Identity`, `initials()` | `src/components/ui/Identity.tsx` | `kc-id`, `kc-initials` | T-03 | name + one sub line only (BR-003) |
| `BatchStamp` | `src/components/ui/BatchStamp.tsx` | `kc-stamp` | T-03 | |
| `Stepper` (Rec.) | `src/components/ui/Stepper.tsx` | `kc-steps` | T-03 | `aria-current="step"`; horizontal on phone |
| `PublicShell` (Navigation, visitor) | `src/components/ui/PublicShell.tsx` | `kc-public*`, `kc-wordmark` | T-03 | header with one link, disclaimer footer |
| `Icon` | `src/components/ui/Icon.tsx` | inline SVG from `assets/icons` | T-03 | decorative only; no icon package |
| Auth-only pieces | `src/styles/components.css` "Additions (T-03)" | `kc-auth-card`, `kc-demo`, `kc-drop` states, `kc-file`, `kc-track`, `kc-spin`, `kc-tag-stamp` | T-03 | tokens only |
| `AppShell`, `VisitorHeader` (Navigation) | `src/components/shell/AppShell.tsx` | `kc-sidebar`, `kc-topbar`, `kc-tabbar`, `kc-app*`, `kc-badge`, `kc-icon-btn`, `kc-avatar` | T-04 | student, admin and visitor variants; sidebar from 960 px, tab bar below; Messages badge = real count; offline state keeps the page mounted |
| `StateBlock` | `src/components/shell/StateBlock.tsx` | `kc-state*` | T-04 | S19, S23, S25 and placeholders; optional decorative code ("404") drawn by CSS |
| `NoAccess` | `src/components/shell/NoAccess.tsx` | `StateBlock` | T-04 | S25, reasons `department` and `admin` |
| `Placeholder` | `src/components/shell/Placeholder.tsx` | `StateBlock` | T-04 | PLACEHOLDER for Phase-1 pages whose task has not landed; names the task |
| `NotFoundState`, `ServerErrorState` | `src/components/shell/ErrorStates.tsx` | `StateBlock` | T-04 | S23 copy |
| `LogOutButton` | `src/components/shell/LogOutButton.tsx` | `Button` | T-04 | |
| `Dialog` | `src/components/ui/Dialog.tsx` | `kc-dialog` | T-09 | native `<dialog>` + `showModal()`: focus trap, Escape, backdrop click, focus return |
| Messages pieces (MessageBubble, composer, menu) | `src/features/messaging/ui/` | `kc-bubble*`, `kc-thread`, `kc-composer`, `kc-menu*`, `kc-inbox*`, `kc-chat*` | T-09 | own bubble solid green (Q-02, approved screens); failed bubble "Not sent, tap to retry" (Q-04) |
| Shell and messages CSS | `src/styles/components.css` "Additions (T-04)", "Additions (T-09)" | as above | T-04, T-09 | tokens only; approved screens over design-system CSS where they differ (D-213) |
| `Toast` | `src/components/ui/Toast.tsx` | `kc-toast` | T-07 | `role="status"`, auto-hides after 4 s; above the tab bar on phone |
| `PersonRow`, `PersonAction` (Identity with action) | `src/features/people/ui/PersonRow.tsx` | `kc-person*`, `kc-initials` | T-07 | action by `relation`: Message / Request sent / Open chat / Reply / You / cooldown |
| `RequestComposer` (Dialog) | `src/features/people/ui/RequestComposer.tsx` | `Dialog`, `kc-field` | T-07 | S13 "Message request"; counter, help line, inline errors; limit/cooldown handed to the page |
| `BatchHeader` | `src/features/people/ui/BatchHeader.tsx` | `kc-batch-*`, `kc-stamp`, tabs | T-07 | S06/S07 header with Wall / Batchmates tabs |
| People CSS | `src/styles/components.css` "Additions (T-07)" | search input, filters, chips, people grid, batch list | T-07 | tokens only |
| `AdminUsers` (DataTable, SearchInput, FilterSelect, detail panel) | `src/features/admin/ui/AdminUsers.tsx` | `kc-admin-*`, `Dialog`, `Toast`, `Notice` | T-15 | S20; table on desktop with detail beside it, list then detail on phone |
| `StatusPill` (`kc-pill`) | `src/styles/components.css` "Additions (T-15)" | `kc-pill-ok`, `kc-pill-warn`, `kc-pill-danger` | T-15 | Active / N reports / Banned; text always says the status (colour is not the only cue) |
| Button danger (solid) | `src/styles/components.css` | `kc-btn-danger-solid` | T-15 | S20 "Ban user" (filled brick); `kc-btn-danger` stays the outlined variant |
| Home cards (S05) | `src/features/home/ui/HomeView.tsx`, CSS "Additions (T-13)" | `kc-home-hero` (date, greeting, `kc-home-stats`, `kc-home-quick`), `kc-home-requests`, `kc-home-bento`, `kc-home-card`, `kc-home-posts` (PostCard compact rows with avatar, Answered pill, reply chip), `kc-home-legs` (TripOptionCard compact), `kc-home-avatars`, `kc-home-ftf`, `kc-home-empty` | T-13, D-223 | tokens only; reuses `kc-plate-*`, `kc-stamp`, `kc-badge`, `Notice` |
| Sidebar collapse toggle | `src/components/shell/AppShell.tsx` (`useCollapsed`) | `kc-side-toggle`, `kc-app.is-collapsed`, `kc-side-label` | D-217 | desktop only; `aria-expanded`, "Collapse/Expand sidebar"; saved in localStorage |

| `PostCard`, `VoteButton`, `AuthorLine`, `PostLabels` | `src/features/walls/ui/PostCard.tsx`, `VoteButton.tsx` | `kc-postcard`, `kc-votebox`, `kc-vote-btn`, `kc-vote-pill`, `kc-post-label*`, `kc-pts`, `kc-post-tag`, `kc-hit` | T-06 | Vote column (cards, S08 post) or pill (replies); own content and admin: count only; whole card links to S08 |
| `SegmentedSwitch` | `src/features/walls/ui/SegmentedSwitch.tsx` | `kc-seg`, `kc-seg-option` | T-06 | radiogroup, roving tabindex, arrow keys; sort Newest / Most upvoted, Top / Newest |
| `Menu` (overflow ⋯) | `src/features/walls/ui/Menu.tsx` | `kc-menu*`, `kc-menu-reason` | T-06 | `aria-haspopup="menu"`, arrows, Escape returns focus; disabled item shows its reason ("Has accepted answer") |
| `WallFeed` | `src/features/walls/ui/WallFeed.tsx` | `kc-wall-*`, `kc-fab` | T-06 | sort + search + list + Show more + every state (skeleton, empty, no results, error); reuse for T-13 previews |
| Reply thread, `ReplyComposer` | `src/features/walls/ui/ReplyThread.tsx`, `ReplyComposer.tsx` | `kc-reply*`, `kc-accepted`, `kc-composer-card` | T-06 | two levels, accepted band, counter 0 / 1,000 |
| `PostForm`, `TagInput`, wall radio cards, toggle | `src/features/walls/ui/PostForm.tsx`, `TagInput.tsx` | `kc-post-form`, `kc-wall-choice`, `kc-tag-box`, `kc-tag-chip`, `kc-switch`, `kc-question-toggle` | T-06 | S09 new/edit; toggle is a checkbox with `role="switch"` |
| `Profile`, `SavedHomeSection`, `BlockedSection` (settings rows) | `src/features/profile/ui/Profile.tsx`, `ProfileLists.tsx` | `kc-prof-*`, `kc-btn-text-danger`, `Dialog`, `Toast`, `Notice` | T-14 | S17; label/value rows with an action on the right; inline edit card (green border); text-style danger button for Remove / Delete account |

Not built yet (rest of T-01): RouteLeg, the `/dev/components` gallery. (Dialog, Toast, navigation shells: T-04/T-07/T-09; PostCard, SegmentedSwitch, Menu: T-06.)

## Tooltip, dropdown, table, badge notes

- **Tooltips:** not used in approved screens. Do not add tooltips as the only way to convey information.
- **Dropdowns:** native `<select>` styled as `kc-input` (approved screens show ▾ selects).
- **Badges:** `kc-count` (yellow pill) for unread/pending; "Question", "Answered", "Accepted answer", "Banned", "Active", "3 reports" as text labels.
- **Tables:** admin users only.

## Building rules

1. Reuse before you build: check this file and existing code first.
2. New component → add a row here (and in the design-system README if it is shared) in the same PR.
3. No hard-coded hex values in components; use tokens.
