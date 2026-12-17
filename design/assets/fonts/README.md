# Fonts

| Family | Role | Source | Licence |
|---|---|---|---|
| Bricolage Grotesque (variable, opsz 12–96, weights 500–800 used) | Display: page titles, batch stamp, route plates | Google Fonts | SIL Open Font License 1.1 — [`OFL-bricolagegrotesque.txt`](OFL-bricolagegrotesque.txt) |
| Inter Tight (weights 400, 500, 600, 700 used) | Everything else | Google Fonts | SIL Open Font License 1.1 — [`OFL-intertight.txt`](OFL-intertight.txt) |

The licence texts were copied from the `google/fonts` repository. Both fonts are free for commercial and non-commercial use, including web embedding.

**Font binaries are not included** in this package. Production should load them with `next/font/google` (Recommendation), which downloads and self-hosts them at build time:

```ts
import { Bricolage_Grotesque, Inter_Tight } from "next/font/google";
export const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
export const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });
```

The prototypes load them from `fonts.googleapis.com` (needs internet to render correctly).
