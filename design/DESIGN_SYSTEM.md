# Design system

> **Approved** (design system "campus notice board", 17 December 2026). Machine-readable values: [`DESIGN_TOKENS.json`](DESIGN_TOKENS.json). Original design-system files (README, tokens, component CSS and previews): [`design-system/`](design-system/). Components: [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md). If a value here and `DESIGN_TOKENS.json` differ, `DESIGN_TOKENS.json` wins (it is generated from the original `design-system/tokens.json`).

## 1. Direction

Calm, readable and trustworthy, like a well-kept department notice board: warm paper, deep ink green, highlighter yellow for what is new. One bold local touch lives in the trip planner: route plates styled like Karachi bus route boards. Light mode only for Phase 1.

**Never** use the KU crest, logo or official colours. The landing page keeps "A student project, not an official University of Karachi service."; the desktop sidebar foot shows "Not an official University of Karachi service."

## 2. Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F7F3EA` | Page background everywhere |
| `paper-raised` | `#FFFDF8` | Cards, sheets, inputs, others' chat bubbles |
| `paper-sunk` | `#EFE9DC` | Sidebar, tab bar, grouped list background, skeletons |
| `line` | `#E2DACB` | Hairline borders and dividers |
| `line-strong` | `#948A78` | Input and control borders (3.3:1 on paper-raised). Not card edges |
| `ink` | `#1E2A24` | Primary text on every light surface |
| `ink-muted` | `#56615B` | Secondary text (5.8:1 on paper) |
| `green` | `#1F5B45` | Brand/action: primary buttons, active nav, links, focus ring, KU point legs |
| `green-deep` | `#16402F` | Hover/pressed of green surfaces |
| `green-soft` | `#DCEBE3` | Selected rows, accepted-answer band, own chat bubbles per DS README (screens differ, see Q-02) |
| `on-green` | `#FFFFFF` | Text/icons on green |
| `highlight` | `#F5C842` | NEW markers, unread counts, batch stamp. Never text colour |
| `highlight-soft` | `#FCEFC0` | Search-match highlights, info notices |
| `brick` | `#A8372A` | Errors, destructive actions, report, block |
| `brick-soft` | `#F6DDD7` | Error notice background |
| `on-brick` | `#FFFFFF` | Text on brick buttons |
| `bus` | `#9A4A12` | Public bus legs/plates (trip planner only) |
| `chingchi` | `#2D4F8A` | Chingchi legs/plates (trip planner only) |
| `walk` | `#56615B` | Walking legs (dotted line, outlined plate) |
| `focus-ring` | `#1F5B45` | Keyboard focus |

Colour roles: `green` is the one action colour. `highlight` marks what is new. `brick` is errors/destructive only. `bus`, `chingchi`, `green` (point) and `walk` belong to the trip planner only.

## 3. Typography

Fonts: **Bricolage Grotesque** (display: page titles, batch stamp, route plates) and **Inter Tight** (everything else), both from Google Fonts under the SIL Open Font License 1.1 (see [`assets/fonts/README.md`](assets/fonts/README.md)).

| Style | Family | Size / line | Weight | Extra |
|---|---|---|---|---|
| display-xl | display | 44 / 46 | 700 | −0.02em |
| h1 | display | 28 / 34 | 700 | −0.01em |
| h2 | display | 21 / 28 | 650 | — |
| plate | display | 15 / 18 | 800 | 0.02em |
| title | sans | 17 / 24 | 600 | — |
| body | sans | 15 / 23 | 400 | — |
| body-strong | sans | 15 / 23 | 600 | — |
| meta | sans | 13 / 18 | 450 | — |
| label | sans | 12 / 16 | 600 | 0.06em, uppercase |

Fallbacks: display `"Bricolage Grotesque", "Inter Tight", system-ui, sans-serif`; sans `"Inter Tight", system-ui, -apple-system, "Segoe UI", sans-serif`. Recommendation: load both with `next/font/google` (self-hosted at build, no runtime Google request).

## 4. Spacing, radius, borders, shadows

- Spacing (4 px base): `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16 (phone gutter, phone card padding), `space-5` 24 (desktop card padding, gap between feed cards on desktop), `space-6` 32 (section gap, desktop gutter), `space-7` 48 (landing rhythm).
- Radius: `radius-sm` 6 (tags, plates), `radius-md` 10 (buttons, inputs, cards), `radius-lg` 16 (sheets, dialogs, bubbles), `radius-pill` 999 (counts, switch, initials).
- Borders: 1 px `line` on cards; 1 px `line-strong` on controls; error fields thicken the border in `brick`.
- Shadows: `shadow-pin` `0 1px 0 #E2DACB, 0 2px 0 #E2DACB` (pinned card bottom edge); `shadow-pop` `0 10px 28px rgba(30,42,36,0.14)` (menus, dialogs, toasts only). No gradients, no frosted glass.

## 5. Layout, grid, breakpoints

| Token | Value | Use |
|---|---|---|
| `content-max` | 720 px | Max width of feeds, chat, forms on desktop |
| `page-max` | 1180 px | Max width of the desktop frame |
| `sidebar-w` | 248 px | Desktop left navigation |
| `tabbar-h` | 64 px | Phone bottom tab bar (+ safe area) |
| `breakpoint-desktop` | 960 px | ≥ 960: sidebar replaces tab bar |

No column grid is defined (flag: unknown). Layout is single-column content inside `content-max`, with some desktop screens using a two-column split (e.g. Messages list + chat, Trip form + results). See [`RESPONSIVE_GUIDELINES.md`](RESPONSIVE_GUIDELINES.md).

## 6. Iconography

Lucide icons, outline, stroke 1.75, 20 px in lists, 24 px in the tab bar, `currentColor`. No filled sets, no emoji, no illustrations of people. Empty states: one icon in a `green-soft` circle. The 21 icons used by the prototypes are exported to [`assets/icons/`](assets/icons/) (mapping to Lucide names in [`assets/README.md`](assets/README.md)). Recommendation: use the `lucide-react` package in production (requires approval as a dependency).

## 7. Logo / wordmark

There is no logo image. The wordmark is text: **"KU"** in ink + **"Connect"** in green, Bricolage Grotesque 800. See [`assets/logo/wordmark.svg`](assets/logo/wordmark.svg) (an SVG built from text for reference; production renders it as live text).

## 8. Signature elements

- **Batch stamp:** yellow (`highlight`) stamp, rotated 2°, display face, e.g. "UBIT · BSCS / 2027". Only in My batch header and signup success.
- **Pinned cards:** `paper-raised` + `line` border + `shadow-pin`.
- **Route plates:** chunky coloured plates per trip leg with the mode word ("POINT", "BUS", "CHINGCHI", "WALK").

## 9. Motion

150 ms ease-out for hover and press; 200 ms for sheets/dialogs. Nothing moves by itself. All motion stops under `prefers-reduced-motion`. Toasts disappear after 4 s.

## 10. Accessibility baseline

Text 4.5:1 on its surface; control borders 3:1; focus = 2 px `paper` gap then 2 px `focus-ring`; touch targets ≥ 44×44 px; route legs distinguished by plate text and icon, not colour alone; labels above inputs (never placeholder-only).

## 11. Content rules

Voice: a helpful senior. Plain short sentences, second person, sentence case everywhere, no exclamation marks, no emoji in UI chrome. Buttons start with a verb ("Send request", "Post to batch", "Plan my trip"). People shown as "Name · Department · Batch". Karachi place and route names as people say them (Gulshan-e-Iqbal, NIPA Chowrangi, Silver Jubilee Gate, Maskan Gate, W-11, Point 6). Trust labels are part of the copy ("Source: KU point list, June 2025").
