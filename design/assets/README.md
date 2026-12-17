# Assets

| Folder | Contents | Status |
|---|---|---|
| [`icons/`](icons/) | 21 SVG icons used in the approved prototypes, exported from the prototype generator's icon set. 24×24, outline, `stroke="currentColor"`, stroke 1.75. | Exported (real files) |
| [`logo/`](logo/) | `wordmark.svg`: reference rendering of the text wordmark "KU" (ink) + "Connect" (green). There is **no logo image or mark**; never use the KU crest. | Reference only |
| [`fonts/`](fonts/) | Font licences and loading instructions. No font binaries. | Licences included |

## Icon mapping (prototype name → closest Lucide icon)

The prototype icons are hand-written Lucide-style paths. In production use the `lucide-react` package (Recommendation, needs approval) with these names. Lucide is licensed ISC.

| File | Use | Lucide name (closest) |
|---|---|---|
| `home.svg` | Home tab | `house` |
| `batch.svg` | My batch tab | `users` |
| `walls.svg` | Walls tab | `messages-square` |
| `trip.svg` | Trip tab | `bus` |
| `more.svg` | More tab | `ellipsis` |
| `msg.svg` | Messages icon | `message-circle` |
| `up.svg` | Upvote | `arrow-big-up` |
| `reply.svg` | Reply | `reply` |
| `flag.svg` | Report | `flag` |
| `search.svg` | Search | `search` |
| `plus.svg` | New post | `plus` |
| `check.svg` | Accepted / done | `check` |
| `book.svg` | First things first | `book-open` |
| `user.svg` | Profile | `user` |
| `alert.svg` | Error notice | `circle-alert` |
| `wifi.svg` | Offline | `wifi-off` |
| `pin.svg` | Drop a pin | `map-pin` |
| `dots.svg` | Overflow menu | `ellipsis-vertical` / `ellipsis` |
| `back.svg` | Back | `chevron-left` |
| `x.svg` | Close | `x` |
| `edit.svg` | Edit | `pencil` |

Check the mapping visually against the screen references when implementing; adjust names if a glyph differs.

## Images and illustrations

None. The design uses no photos, illustrations or people imagery (approved rule). Map tiles in the trip planner are drawn as a placeholder in prototypes; production uses OpenStreetMap tiles with attribution (Q-10, D-019).
