# RouteLeg

One leg of a trip: a route plate, what to do, the source line and minutes. Legs stack in order inside a trip option card.

- Plates: `kc-plate-point` (green, "POINT" over the number), `kc-plate-bus` (bus, "BUS" over W-11), `kc-plate-chingchi` (chingchi), `kc-plate-walk` (outlined).
- The source line is mandatory (BR17). Data from 2024 or earlier adds "may have changed" in `kc-stale`.
- Colour is never the only cue: each plate carries its mode word.
