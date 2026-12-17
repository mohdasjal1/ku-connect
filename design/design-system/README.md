# KU Connect design system

KU Connect is a student-built web app (mobile-first) that helps a new University of Karachi student meet their batch before day one, ask questions on campus walls, and plan the trip from home to their department. This system is the single visual source for the Phase 1 screens and the production build.

**Direction: campus notice board.** Calm, readable and trustworthy, like a well-kept department notice board: warm paper, deep ink green, a highlighter yellow for what is new. One bold local touch lives in the trip planner: route plates styled like Karachi bus route boards.

KU Connect is not an official University of Karachi product. Never use the KU crest, logo or official colours, and keep the footer line "A student project, not an official University of Karachi service." on the landing page.

## Content fundamentals

- **Voice:** a helpful senior. Plain, short sentences, second person. "Your batch is filling up." not "Welcome to the ultimate campus experience!"
- **Language:** English UI. Karachi place names exactly as people say them: Gulshan-e-Iqbal, NIPA Chowrangi, Silver Jubilee Gate, Maskan Gate. Route names as written on buses: W-11, D-7, Point 6.
- **Sentence case** for everything (buttons, headings, tabs). No exclamation marks, no emoji in UI chrome.
- **Buttons start with a verb:** "Send request", "Post to batch", "Plan my trip".
- **People are shown as name, department and batch only**, for example "Hira Khan · UBIT · BSCS 2027". Never a photo, phone or home area.
- **Trust labels are part of the copy:** every transport leg says where the data came from and when it was checked ("Source: KU point list, June 2025 · may have changed").

## Visual foundations

- **Surfaces:** `paper` is the page. Content sits on `paper-raised` cards with a `line` border and the `shadow-pin` bottom edge, like a pinned notice. `paper-sunk` is for navigation chrome and grouped backgrounds. No gradients, no frosted glass, no soft floating shadows except `shadow-pop` on menus, dialogs and toasts.
- **Colour roles:** `green` is the one action colour (primary button, active tab, links, focus). `highlight` marks what is new or unread, never text. `brick` is for errors and destructive actions only. `bus`, `chingchi`, `green` (point) and `walk` belong to the trip planner and nowhere else.
- **Type:** `Bricolage Grotesque` (display family) for page titles, the batch stamp and route plates; `Inter Tight` (sans family) for everything else. Load both from Google Fonts. Body text is 15px with 23px leading.
- **Spacing:** a 4px base; use the `space-*` steps only. Phone gutter `space-4`; desktop gutter `space-6`; cards in a feed are `space-4` apart on phone, `space-5` on desktop.
- **Shape:** `radius-md` for buttons, inputs and cards; `radius-sm` for tags and route plates; `radius-lg` for sheets and chat bubbles; `radius-pill` for counts and initials.
- **Layout:** below `breakpoint-desktop` (960px) the app uses a top bar and a bottom tab bar (`tabbar-h`). From 960px up, a left sidebar (`sidebar-w`) replaces the tab bar and content centres at `content-max`.
- **Signature elements:** the **batch stamp** (a slightly rotated yellow stamp reading "BSCS 2027"), **pinned cards** (heavier bottom edge) and **route plates** (chunky coloured plates for each leg of a trip).
- **Motion:** 150ms ease-out for hover and press, 200ms for sheets. Nothing moves by itself. All motion stops under `prefers-reduced-motion`.
- **Accessibility:** text meets 4.5:1 on its surface (see each token's note); control borders use `line-strong` (3:1). Keyboard focus is a 2px `paper` gap then a 2px `focus-ring`. Touch targets are at least 44 by 44px. Route legs are told apart by plate text and icon as well as colour.

## Iconography

Use Lucide icons (stroke 1.75, 20px in lists, 24px in the tab bar), coloured with `currentColor`. No filled icon sets, no emoji, no illustrations of people. Empty states use a single icon in a `green-soft` circle, not an illustration.

## Components

All components are plain CSS classes in `components/bundle.css` (prefix `kc-`), so the team can use them with any React setup. Each component folder has a README with usage rules and a live preview.

| Component | Use |
|---|---|
| Button | Actions; one primary per view |
| Field | Text, select and file inputs with label, help and error |
| Identity | A person as name · department · batch, with initials |
| BatchStamp | The batch name as a stamp in headers |
| PostCard | Wall posts (batch, department, general) with votes |
| RouteLeg | One leg of a trip, with a route plate |
| MessageBubble | Chat messages, own and others' |
| Navigation | Phone tab bar and desktop sidebar |
| StateBlock | Empty, loading, error and success states |

## Using this system

Developers: copy the colour, spacing and radius values as CSS custom properties named exactly as the tokens (`--paper`, `--space-4`), load the two Google Fonts, and include `components/bundle.css`. Designers: build screens only from these tokens and components; if a screen needs something new, add it here first.
