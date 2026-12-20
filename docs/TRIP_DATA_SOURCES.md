# Trip planner data sources (T-10 draft)

Status: **draft, 18 December 2026** (added to the repository 19 December 2026, T-10).
Seed files: `prisma/seed/trip/*.json`, loaded by `prisma/seed/trip.ts` (`npm run db:seed`). Regenerate with `python prisma/seed/trip/generate_seed.py prisma/seed/trip`. Validated by `tests/unit/trip-seed-data.test.ts` (`npm test`).

## Areas seeded (Q-11 / T-10 step 1)

| Area | Centre | Radius | Why |
|---|---|---|---|
| Gulshan-e-Iqbal | Gulshan Chowrangi (24.9246, 67.0913) | 2.5 km | Prototype default (Block 13); Points 6 and 9 pass Gulshan Chowrangi |
| Gulistan-e-Jauhar | Jauhar midpoint (24.9175, 67.1300), to verify | 3 km | Nearest area to KU; buses 11-C, G-21, G-25, Safari Coach |
| Nazimabad | Nazimabad (24.9059, 67.0307) | 2.5 km | Point 8 starts at Bismillah Hotel, Nazimabad; bus 45-A to NIPA |

Korangi stays **not covered** for the "Area not covered" state, even though Points 1 and 2 start there.

## Engine constants (Q-09, defaults kept)

Vehicle-change penalty 5 min · walking 80 m/min · walk edges only under 500 m · up to 3 options · stale if last checked on or before 2024-12.

## Sources

| Data | Source | Date used as lastChecked | Licence / note |
|---|---|---|---|
| 9 point routes, pickup window, fares | Team document "Karachi University Point Bus Guide" (checked 13 Dec 2026), citing Hamariweb, 2 June 2025 | 2025-06-02 | Not stale (BR-026). Fares shown "to be confirmed". |
| NIPA-to-campus shuttle | Same guide (reported PKR 5, June 2025) | 2025-06-02 | Departure times unverified |
| Public buses and stop coordinates | DAR Lab Pakistan, *Karachi bus network*, v1, Zenodo [10.5281/zenodo.13951512](https://doi.org/10.5281/zenodo.13951512), 18 Oct 2024 | 2024-10-18 | **CC BY 4.0. Attribution required** in UI leg source line and repo NOTICE. Shows "may have changed". |
| Campus and stop coordinates (9 stops) | OpenStreetMap via Nominatim and Overpass, retrieved 2026-12-19 | n/a (stops have no lastChecked; date is in `coordSource`) | **ODbL 1.0, attribution required** (NOTICE, map credit). All `verified: false`. |
| Silver Jubilee Gate to UBIT walk (18 min) | **Estimate** from the project specification (docs/SPEC.md example), not a field survey | 2026-12-17 | To time on foot |
| Gate-to-department walks, campus coordinates | Team survey (see [`TRIP_CAMPUS_SURVEY.md`](TRIP_CAMPUS_SURVEY.md)) | date of survey | Pending |

Attribution text for NOTICE and the UI: *"Bus routes: DAR Lab Pakistan, Karachi bus network (2024), CC BY 4.0."*

## Findings (Q-25)

1. **W-11 and D-7 are not in the DAR Lab dataset.** The edge list has no route named W-11, W11, D-7 or D7. The spec and prototype examples ("W-11 to NIPA") need a different bus or a team-collected W-11 route. Recommendation: use buses that are in the dataset (for example D-10, 7-K, 45-A, G-25) and change the example copy.
2. **The dataset's `Karachi_university` node has wrong coordinates** (24.879, 67.048, which is outside campus). Buses that list KU (11-C, G-21, Safari Coach, 7-H) are mapped to the Silver Jubilee Gate stop instead. This needs one ride to confirm.
3. Some DAR Lab Korangi nodes share one coordinate pair. They are flagged as unverified. Korangi is not a seeded area.
4. Ride minutes between stops are **estimates** (straight line × 1.3 at 18 km/h for points, 15 km/h for buses). Neither source lists stop-by-stop times. Each route carries `minutesBasis` saying so.
5. **The old Silver Jubilee Gate point (24.9270, 67.1101) was off campus**, about 970 m from the gate. It is replaced by a provisional reference: the OpenStreetMap "KU Stop" bus stop (node/4773096321, 24.93075, 67.11879). This is not a confirmed gate entrance; verify on site.
6. Bus fares are not in either source. The seed shows "about Rs 50-80 (team to confirm)".

## Out of scope

Chingchi hops are not modelled (team decision, 19 December 2026). Trips use walk, bus and point legs only.

## Not seeded

Points 1–5 and 7 are seeded as routes, but most of their stops have no coordinates. The engine can show them, but it cannot reach them from a pin until coordinates are added. That is fine because those areas are not covered.

## Seeded rows versus draft (schema limits)

The schema needs coordinates on every `Stop`, minutes on every `RouteStop`, and minutes plus a date on every `Walk`. `prisma/seed/trip.ts` invents no values, so:

- Stops without coordinates are not seeded (all 5 department stops, Maskan Gate, Point Terminal and 26 point-only landmarks). Department stops link to `Department` by name once they have coordinates.
- A route keeps its longest run of complete stops that ends at its last stop (the KU end), renumbered 1..n. A route with fewer than 2 such stops is seeded without stops. The seed prints every skipped item.
- Walks are seeded only when both stops are seeded and the walk has minutes and a date. Today none are (UBIT has no coordinates yet).
- Draft fields with no schema column stay only in the JSON: `Stop.coordSource`, `Stop.verified`, `Route.minutesBasis`, `Route.note`, `Area.centreSource`, and all of `constants.json` (Q-09).

## OpenStreetMap coordinates (retrieved 2026-12-19)

| Stop id | Lat, lng | OSM feature | Confidence |
|---|---|---|---|
| ku-maskan-gate | 24.93471, 67.10564 | node/5241219258 "University Maskan Gate" | High |
| dept-pharmacy | 24.94078, 67.11776 | node/5330851456 "Faculty of Pharmacy" | High |
| gharibabad | 24.90887, 67.05728 | node/5157033890 bus stop (side to confirm) | High |
| nagan-chowrangi | 24.96504, 67.06687 | node/3655863352 junction | High |
| 2-minute-chowrangi | 24.99995, 67.06471 | node/7823179148 "Two Minute Chowrangi" junction | High |
| ku-point-terminal | 24.94346, 67.12156 | way/545273421 "Point Terminal", centre of the square | High |
| dept-ubit | 24.94554, 67.11545 | way/545273418 "DCS-UBIT", building centre, not entrance | High |
| dept-mass-comm | 24.94407, 67.11468 | way/545273420, building centre, not entrance | High |
| ku-silver-jubilee-gate | 24.93075, 67.11879 | node/4773096321 "KU Stop" bus stop | Medium, **provisional** |

All 9 stay `verified: false` until checked on site. Still pending: Business Administration, Applied Physics, Golimar Chowrangi, Bismillah Hotel, Liaquatabad No. 10, Liaquatabad Dak Khana, Kala School and the other point landmarks.

**Licence.** Coordinates taken from OpenStreetMap stay under the ODbL 1.0. Credit "© OpenStreetMap contributors" is in `NOTICE`, and the Leaflet map credit must stay visible on the trip screens (T-12). If the stops data is ever published as a dataset, that dataset must be offered under the ODbL too. Only a few points are copied (likely an insubstantial extract), but we attribute anyway. This is the team's reading, not legal advice.

## Pending before T-10 is field-verified (2026-12-19)

Seeded in the database on 2026-12-19 (trip-only seed): 27 stops, 20 routes, 73 route stops, 1 walk, 3 areas. Nothing below is verified.

- **Stop coordinates:** 25 of 52 stops have none. Six matter for the seeded areas: Business Administration, Applied Physics, and the Point 8 and Point 6 boarding stops Bismillah Hotel, Golimar Chowrangi, Liaquatabad No. 10 and New Karachi Kala School. The other 19 serve areas that are not covered.
- **Campus walking times:** none has been timed on foot. Silver Jubilee Gate to UBIT is the spec's 18 min, an estimate; a map estimate gives about 27 min (straight line x1.3 at 80 m/min). Pharmacy, Mass Communication, Business Administration and Applied Physics have no walk. Building entrances are not pinned, and the Silver Jubilee Gate position is provisional.
- **KU Point fares and timings:** pickup 7:15-7:45 AM and return from 1:30 PM come from a secondary source (team doc citing Hamariweb, June 2025). The fare is "to be confirmed" (task: reported PKR 10-20; data text says PKR 10). The NIPA shuttle has no times. The KU Transport Office must confirm.
- **Bus fares:** the seed text "about Rs 50-80 (team to confirm)" has no source.
- **Bus directions:** DAR Lab routes are stored one way. Whether buses run both ways is unverified. Stored one way, Nazimabad has no valid route to KU. To decide in T-11 (Q-39).
- **Ride minutes:** all are estimates (straight line x1.3 at 18 km/h point, 15 km/h bus). None is field-verified.
