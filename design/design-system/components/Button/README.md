# Button

Buttons trigger one action, labelled with a verb in sentence case. **Primary** (`green`) appears at most once per view, for the thing the page is for: "Send request", "Post to batch", "Plan my trip". Default is the outlined button. **Ghost** is for low-weight actions inside cards ("Reply"). **Danger** (`brick` outline) is for Block, Report and Delete, and always opens a confirmation.

- Classes: `kc-btn`, plus `kc-btn-primary`, `kc-btn-ghost`, `kc-btn-danger`; size `kc-btn-sm`; full width `kc-btn-block`.
- Minimum height 44px (36px for `kc-btn-sm`, desktop only).
- Loading: keep the width, swap the label for "Sending…" and set `disabled`.
