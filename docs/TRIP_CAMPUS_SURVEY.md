# Campus and area survey sheet (T-10)

Fill this in on campus or on a ride, then update `prisma/seed/trip/*.json` (or `prisma/seed/trip/generate_seed.py`, then rerun it) and set `lastChecked` to the survey date.
Get coordinates by long-pressing the spot in Google Maps or OpenStreetMap and copying the lat, lng.

## 1. Campus points (stops.json)

| Stop id | Place | Lat, lng | Checked by / date |
|---|---|---|---|
| ku-silver-jubilee-gate | Silver Jubilee Gate (where buses drop) | OSM, to verify: 24.93075, 67.11879 (KU Stop, provisional) | |
| ku-maskan-gate | Maskan Gate | OSM, to verify: 24.93471, 67.10564 | |
| ku-point-terminal | Point Terminal (near Shuttle Depot) | OSM, to verify: 24.94346, 67.12156 | |
| dept-ubit | UBIT main entrance | OSM, to verify: 24.94554, 67.11545 (building centre) | |
| dept-pharmacy | Faculty of Pharmacy entrance | OSM, to verify: 24.94078, 67.11776 | |
| dept-mass-comm | Mass Communication entrance | OSM, to verify: 24.94407, 67.11468 (building centre) | |
| dept-business-admin | Business Administration entrance | | |
| dept-applied-physics | Applied Physics entrance | | |

## 2. Walks on foot (walks.json), minutes at normal pace

| From | To | Minutes | Date |
|---|---|---|---|
| Silver Jubilee Gate | UBIT | (spec says about 18) | |
| Silver Jubilee Gate | Pharmacy | | |
| Silver Jubilee Gate | Mass Comm | | |
| Silver Jubilee Gate | Business Admin | | |
| Silver Jubilee Gate | Applied Physics | | |
| Maskan Gate | each of the 5 departments | | |
| Point Terminal | Silver Jubilee Gate | | |

## 3. One ride each (fixes estimated minutes)

| Route | Start, end | Observed minutes | Fare paid | Date |
|---|---|---|---|---|
| Point 6 | Gulshan Chowrangi to Silver Jubilee Gate | | | |
| Point 8 | Bismillah Hotel to Silver Jubilee Gate | | | |
| Bus 11-C or Safari Coach | Does it really stop at Silver Jubilee Gate? | | | |
| Bus 45-A | Nazimabad to NIPA | | | |
| NIPA shuttle | NIPA to campus: times and fare | | | |

## 4. Ask the KU Transport Office

Call 021-99261300 ext. 2214. Ask for the current route sheet, boarding times, return bay and fare.
