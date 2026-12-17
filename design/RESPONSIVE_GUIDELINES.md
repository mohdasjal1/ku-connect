# Responsive guidelines

> **Approved:** mobile-first; one breakpoint at 960 px; usable at 360 px and desktop (AC26); layout tokens in [`DESIGN_TOKENS.json`](DESIGN_TOKENS.json). Drawn widths: phone 390 px, desktop 1280 px. Everything about other widths is a **Recommendation**.

## Breakpoints

| Range | Layout |
|---|---|
| 360–959 px (phone, small tablet) | Top bar (wordmark + Messages icon) and bottom tab bar (64 px + `env(safe-area-inset-bottom)`). Single column. Gutter 16 px. Cards 16 px apart. |
| ≥ 960 px (desktop) | Left sidebar 248 px replaces the tab bar. Content centred, max 720 px for feeds, chat and forms; whole frame max 1180 px. Gutter 32 px. Cards 24 px apart. |

Tailwind (Recommendation): add a custom screen `desk: '960px'` and use mobile-first classes; do not use Tailwind's default `lg` (1024 px) for the sidebar switch.

## Per-pattern rules

| Pattern | Phone | Desktop |
|---|---|---|
| Messages + chat | List page, chat as its own page with back | Two panes: list and open chat |
| Trip planner | Form, then options, then map stacked | Form + options left, map right |
| Admin users table | Stacked cards (name, email, dept · batch, status) | Table |
| Home | One column in the drawn order | Two columns as drawn |
| Dialogs | Bottom sheet or centred card full-width minus 16 px | Centred card, max 480 px |
| Composer (chat) | Fixed above tab bar; keyboard pushes it up | Bottom of chat pane |
| Long names | Truncate with ellipsis in lists, full in headers | Same |

## Testing widths

360, 390, 768, 960, 1280 and 1440 px. 360 px is the hard minimum: no horizontal scroll, no clipped buttons, touch targets ≥ 44 px.

## Known prototype quirks (do not copy)

- The prototype state bar at the top is review-only.
- Phone chat shows both the app top bar and chat header (Q-18): keep as designed unless the team decides otherwise.
- Full-page phone exports may show empty paper below short content; this is the export, not a design requirement.
