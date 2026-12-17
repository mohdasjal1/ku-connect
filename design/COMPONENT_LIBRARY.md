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
| `MapPanel` | Trip | Leaflet + OSM tiles (Q-10 approved, D-019); pin drop + path lines in leg colours |
| `TripOptionCard` | Trip, Home | Rank label, total minutes, fare, legs |
| `ComposerBar` | Chat | Textarea + send icon button; disabled text "Waiting for {name} to accept" |
| `Avatar initials` | Everywhere | Part of Identity; two letters on `green-soft`, `radius-pill`; never a photo |
| `ComingSoonCard` | More, Soon | Title, one line, "Soon" chip |
| `MarkdownEditor` (simple) | Admin guide | Toolbar B, H2, List, Link + textarea (Q-15, Q-21) |

## Tooltip, dropdown, table, badge notes

- **Tooltips:** not used in approved screens. Do not add tooltips as the only way to convey information.
- **Dropdowns:** native `<select>` styled as `kc-input` (approved screens show ▾ selects).
- **Badges:** `kc-count` (yellow pill) for unread/pending; "Question", "Answered", "Accepted answer", "Banned", "Active", "3 reports" as text labels.
- **Tables:** admin users only.

## Building rules

1. Reuse before you build: check this file and existing code first.
2. New component → add a row here (and in the design-system README if it is shared) in the same PR.
3. No hard-coded hex values in components; use tokens.
