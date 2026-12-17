# Prototypes (REFERENCE ONLY)

These are the approved KU Connect screen boards from the Claude Design canvas "KU Connect screens", saved as their source HTML (`*.dc.html`). Open [`index.html`](index.html) in a browser to browse them.

- **Reference only. Do not copy this HTML into the production app.** It uses inline styles, fixed sample data and CSS-only radio inputs to switch states.
- Each board has a dark **"Prototype state"** bar at the top. Click a state to see it. The bar is a review tool, not a UI element.
- `support.js` is an empty local stub. In Claude Design the boards load a canvas runtime that cannot be exported; the boards do not need it to display.
- Fonts load from `fonts.googleapis.com`; without internet the text falls back to system fonts.
- `Main.dc.html` is the desktop landing page (S01); `Landing-phone.dc.html` is its phone version. Every other screen is `Name.dc.html` (desktop, 1280 px) plus `Name-phone.dc.html` (390 px).
- [`canvas.json`](canvas.json) is the canvas metadata (board order, notes).
- [`_generator/`](_generator/) holds the Python scripts that produced the boards (`shell.py` shared shell and icons; `g2.py`–`g5.py` screen groups). They are the editable source. Group 1 boards (landing, auth) were written by hand and have no generator script. Running the scripts is not needed.

## Where the high-resolution images are

[`../screens/`](../screens/): one PNG per state per device, 2× scale. Index: [`../DESIGN_INDEX.md`](../DESIGN_INDEX.md).

## Manual export from Claude Design (if you need fresh copies)

There is **no native Claude Design handoff bundle** for this canvas. If the canvas changes and you need new exports:

1. Open the canvas in Claude: `https://claude.ai/artifact/81KzG8G7sbbpPmGMABbq3e` (requires access granted by the owner).
2. Open the board you need from the canvas page list.
3. To save source: ask Claude in that project to export the board files, or use the artifact's file list to download each `.dc.html`.
4. To save images: open the board, pick each state in the "Prototype state" bar, and take a full-page browser screenshot at 2× (Chrome DevTools → Ctrl+Shift+P → "Capture full size screenshot") with the window at 1280 px (desktop) or device mode 390×844 (phone).
5. Save into `design/screens/Sxx-name/` using the pattern `desktop--NN-state-name.png` and update `screens/manifest.json` and `DESIGN_INDEX.md`.

The design system artifact is at `https://claude.ai/artifact/GhMBUHiiZHBaaDMQh1i3Kd` (source copy in [`../design-system/`](../design-system/)).
