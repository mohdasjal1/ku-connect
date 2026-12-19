import json, math, sys
OUT = sys.argv[1]
DAR = "DAR Lab Karachi bus network (CC BY 4.0), Zenodo 10.5281/zenodo.13951512"
DAR_DATE = "2024-10-18"
PT = "KU Point Bus Guide (team doc) citing Hamariweb, 2 June 2025"
PT_DATE = "2025-06-02"
SURVEY = "PENDING team survey"

# id: (name, lat, lng, type, coordSource, verified)
stops = {
 # KU side (approximate; team to pin on campus)
 "ku-silver-jubilee-gate": ("KU Silver Jubilee Gate", 24.9270, 67.1101, "GATE", "approx: DAR Lab node university_road; verify on campus", False),
 "ku-maskan-gate": ("KU Maskan Gate", None, None, "GATE", SURVEY, False),
 "ku-point-terminal": ("KU Point Terminal", None, None, "POINT_STOP", SURVEY + " (OSM 'Point Terminal')", False),
 "dept-ubit": ("UBIT (Computer Science)", None, None, "DEPARTMENT", SURVEY, False),
 "dept-pharmacy": ("Faculty of Pharmacy", None, None, "DEPARTMENT", SURVEY, False),
 "dept-mass-comm": ("Department of Mass Communication", None, None, "DEPARTMENT", SURVEY, False),
 "dept-business-admin": ("Department of Business Administration", None, None, "DEPARTMENT", SURVEY, False),
 "dept-applied-physics": ("Department of Applied Physics", None, None, "DEPARTMENT", SURVEY, False),
 # city stops from DAR Lab nodes
 "nipa": ("NIPA Chowrangi", 24.917822, 67.0971368, "BUS_STOP", DAR, True),
 "gulshan-chowrangi": ("Gulshan Chowrangi", 24.9246131, 67.0912849, "BUS_STOP", DAR, True),
 "hassan-square": ("Hassan Square", 24.9015402, 67.0738387, "BUS_STOP", DAR, True),
 "sohrab-goth": ("Sohrab Goth", 24.9436845, 67.0843456, "BUS_STOP", DAR, True),
 "urdu-college": ("Urdu College", 24.9130813, 67.0912676, "BUS_STOP", DAR, True),
 "safari-park": ("Safari Park", 24.92050075, 67.11144638, "BUS_STOP", DAR, True),
 "jauhar-mor": ("Jauhar Mor", 24.9100772, 67.1144009, "BUS_STOP", DAR, True),
 "jauhar-chowrangi": ("Jauhar Chowrangi", 24.9240802, 67.1138217, "BUS_STOP", DAR, True),
 "jauhar-square": ("Jauhar Square", 24.91012264, 67.12504037, "BUS_STOP", DAR, True),
 "drive-in-cinema": ("Drive-in Cinema", 24.90125318, 67.11141068, "BUS_STOP", DAR, True),
 "gulistan-e-jauhar": ("Gulistan-e-Jauhar (bus stop)", 24.9311811, 67.1570819, "BUS_STOP", DAR, True),
 "pahalwan-goth": ("Pahalwan Goth", 24.9076695, 67.13925488, "BUS_STOP", DAR, True),
 "nazimabad": ("Nazimabad", 24.905865, 67.0307183, "BUS_STOP", DAR, True),
 "nazimabad-petrol-pump": ("Nazimabad Petrol Pump", 24.91049797, 67.0317775, "BUS_STOP", DAR, True),
 "civic-centre": ("Civic Centre", 24.90068052, 67.07315729, "BUS_STOP", DAR, True),
 "rashid-minhas-road": ("Rashid Minhas Road", 24.9380391, 67.085045, "BUS_STOP", DAR, True),
 "korangi-crossing": ("Korangi Crossing", 24.81718886, 67.10777973, "POINT_STOP", DAR, True),
 "korangi-5": ("Korangi No. 5", 24.8344317, 67.0726736, "POINT_STOP", DAR + " (node shares coords with other Korangi nodes; verify)", False),
 # point-only landmarks without coordinates in DAR Lab
 **{k: (n, None, None, "POINT_STOP", SURVEY + " (not in DAR Lab nodes)", False) for k, n in [
   ("shah-faisal-colony","Shah Faisal Colony"),("drigh-road","Drigh Road"),("shahrah-e-faisal","Shahrah-e-Faisal"),
   ("landhi-babar-market","Landhi Babar Market"),("quaidabad","Quaidabad"),("malir-jinnah-square","Malir Jinnah Square"),
   ("saudabad","Saudabad"),("malir-halt","Malir Halt"),("malir-tunki","Malir Tunki"),("shah-faisal-mcb","Shah Faisal Colony (MCB)"),
   ("shama-centre","Shama Centre"),("drigh-road-station","Drigh Road Station"),("new-karachi-kala-school","New Karachi Kala School"),
   ("2-minute-chowrangi","2-Minute Chowrangi"),("nagan-chowrangi","Nagan Chowrangi"),("orangi-10","Orangi Town No. 10"),
   ("banaras","Banaras"),("abdullah-college","Abdullah College"),("board-office","Board Office"),("karimabad","Karimabad"),
   ("ayesha-manzil","Ayesha Manzil"),("bismillah-hotel-nazimabad","Bismillah Hotel, Nazimabad"),("golimar-chowrangi","Golimar Chowrangi"),
   ("liaquatabad-10","Liaquatabad No. 10"),("liaquatabad-dak-khana","Liaquatabad Dak Khana"),("gharibabad","Gharibabad")]},
}

# OpenStreetMap coordinates (ODbL), approved 2026-12-19. All unverified until checked on site.
OSM = {
 "ku-silver-jubilee-gate": (24.93075, 67.11879, "PROVISIONAL reference: OpenStreetMap node/4773096321 'KU Stop' bus stop on University Road, not a confirmed gate entrance; verify on site, retrieved 2026-12-19 (ODbL). Replaces the earlier guess 24.9270, 67.1101 (about 970 m away, outside campus)"),
 "ku-maskan-gate": (24.93471, 67.10564, "OpenStreetMap node/5241219258 'University Maskan Gate' (barrier=gate), retrieved 2026-12-19 (ODbL)"),
 "ku-point-terminal": (24.94346, 67.12156, "OpenStreetMap way/545273421 'Point Terminal' (place=square), centre of the area, retrieved 2026-12-19 (ODbL)"),
 "dept-ubit": (24.94554, 67.11545, "OpenStreetMap way/545273418 'DCS-UBIT' building, centre of the building (not the entrance), retrieved 2026-12-19 (ODbL)"),
 "dept-pharmacy": (24.94078, 67.11776, "OpenStreetMap node/5330851456 'Faculty of Pharmacy', retrieved 2026-12-19 (ODbL)"),
 "dept-mass-comm": (24.94407, 67.11468, "OpenStreetMap way/545273420 'Department of Mass Communication' building, centre of the building (not the entrance), retrieved 2026-12-19 (ODbL)"),
 "gharibabad": (24.90887, 67.05728, "OpenStreetMap node/5157033890 'Gharibabad' bus stop, Sir Shah Muhammad Suleman Road, retrieved 2026-12-19 (ODbL). Opposite-direction stop node/3281613774 about 110 m away; confirm which side Point 9 uses"),
 "nagan-chowrangi": (24.96504, 67.06687, "OpenStreetMap node/3655863352 'Nagan Chowrangi' junction, retrieved 2026-12-19 (ODbL). Bus station node about 95 m away; confirm boarding spot"),
 "2-minute-chowrangi": (24.99995, 67.06471, "OpenStreetMap node/7823179148 'Two Minute Chowrangi' junction, retrieved 2026-12-19 (ODbL). Bus station node about 165 m away; confirm boarding spot"),
}
for k, (la, lo, src) in OSM.items():
    name, _, _, typ, _, _ = stops[k]
    stops[k] = (name, la, lo, typ, src, False)

POINT_FARE = "to be confirmed (reported PKR 10 per ride, June 2025)"
POINT_WINDOW = "Pickup 7:15-7:45 AM to KU; return from 1:30 PM. Mon-Fri."
points = [
 ("1", ["korangi-crossing","korangi-5","shahrah-e-faisal","nipa"]),
 ("2", ["korangi-5","shah-faisal-colony","drigh-road","nipa"]),
 ("3", ["landhi-babar-market","quaidabad","shahrah-e-faisal","rashid-minhas-road","nipa"]),
 ("4", ["malir-jinnah-square","saudabad","malir-halt","malir-tunki","nipa"]),
 ("5", ["shah-faisal-mcb","shama-centre","drigh-road-station","rashid-minhas-road","jauhar-mor","nipa"]),
 ("6", ["new-karachi-kala-school","2-minute-chowrangi","nagan-chowrangi","sohrab-goth","gulshan-chowrangi","nipa"]),
 ("7", ["orangi-10","banaras","abdullah-college","board-office","karimabad","ayesha-manzil","nipa"]),
 ("8", ["bismillah-hotel-nazimabad","golimar-chowrangi","liaquatabad-10","hassan-square","nipa"]),
 ("9", ["liaquatabad-dak-khana","gharibabad","hassan-square","gulshan-chowrangi","nipa"]),
]
# DAR Lab segments relevant to the 3 areas (subsequences of each bus, as listed in the edge list)
buses = [
 ("D-10", ["drive-in-cinema","jauhar-mor","nipa","gulshan-chowrangi","sohrab-goth"]),
 ("7-K", ["pahalwan-goth","jauhar-chowrangi","nipa","gulshan-chowrangi","sohrab-goth"]),
 ("11-C", ["urdu-college","nipa","safari-park","ku-silver-jubilee-gate"]),
 ("G-21", ["pahalwan-goth","safari-park","ku-silver-jubilee-gate","nipa","hassan-square"]),
 ("G-25", ["gulistan-e-jauhar","jauhar-square","drive-in-cinema","nipa"]),
 ("Safari Coach", ["gulistan-e-jauhar","ku-silver-jubilee-gate","nipa","hassan-square"]),
 ("Gulistan Coach", ["gulistan-e-jauhar","jauhar-square","rashid-minhas-road","nipa","hassan-square"]),
 ("45-A", ["drive-in-cinema","nipa","hassan-square","nazimabad","nazimabad-petrol-pump"]),
 ("G-10", ["nazimabad-petrol-pump","nazimabad"]),
 ("7-H", ["civic-centre","nipa","ku-silver-jubilee-gate"]),
]
NOTE_KU = "DAR Lab stop 'university_road'/'Karachi_university' mapped to Silver Jubilee Gate; DAR Lab KU node coords are wrong (24.879, 67.048). Verify on a ride."

def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[1], a[2], b[1], b[2]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 6371000*2*math.asin(math.sqrt(h))

def leg_minutes(a, b, kmh):
    A, B = stops[a], stops[b]
    if A[1] is None or B[1] is None:
        return None
    return max(2, round(hav(A, B)*1.3/1000/kmh*60))  # 1.3 road-detour factor

routes = []
def add(rid, number, mode, operator, src, date, fare, window, seq, kmh, note=None):
    rs = []
    for i, s in enumerate(seq):
        m = 0 if i == 0 else leg_minutes(seq[i-1], s, kmh)
        rs.append({"stopId": s, "order": i+1, "minutesFromPrevious": m})
    routes.append({"id": rid, "number": number, "mode": mode, "operator": operator, "source": src,
                   "lastChecked": date, "fare": fare, "pickupWindow": window,
                   "minutesBasis": f"ESTIMATE: straight-line x1.3 at {kmh} km/h; replace with observed minutes; recalculated 2026-12-19 with OpenStreetMap stop coordinates (Silver Jubilee Gate provisional); not field-verified",
                   "note": note, "stops": rs})

for n, seq in points:
    add(f"point-{n}", f"Point {n}", "POINT", "University of Karachi", PT, PT_DATE, POINT_FARE, POINT_WINDOW,
        seq + ["ku-silver-jubilee-gate"], 18, "Guide lists all 9 routes ending at Silver Jubilee Gate via NIPA.")
add("ku-nipa-shuttle", "NIPA shuttle", "POINT", "University of Karachi", PT, PT_DATE,
    "to be confirmed (reported PKR 5, June 2025)", "Departure times unverified", ["nipa", "ku-silver-jubilee-gate"], 18,
    "NIPA-to-campus shuttle reported in June 2025; times unverified.")
for n, seq in buses:
    add("bus-" + n.lower().replace(" ", "-"), n, "BUS", None, DAR, DAR_DATE, "about Rs 50-80 (team to confirm)", None, seq, 15,
        NOTE_KU if "ku-silver-jubilee-gate" in seq else None)

# Chingchi hops are out of scope (team decision, 2026-12-19).

walks = []
for g in ["ku-silver-jubilee-gate", "ku-maskan-gate"]:
    for d in [k for k in stops if k.startswith("dept-")]:
        walks.append({"fromStopId": g, "toStopId": d, "minutes": 18 if (g, d) == ("ku-silver-jubilee-gate","dept-ubit") else None,
                      "source": SURVEY if (g, d) != ("ku-silver-jubilee-gate","dept-ubit") else "ESTIMATE from the project specification (docs/SPEC.md example: 'walk 18 min to UBIT'), not a field survey; team to time on foot",
                      "lastChecked": "2026-12-17" if (g, d) == ("ku-silver-jubilee-gate","dept-ubit") else None})
walks.append({"fromStopId": "ku-point-terminal", "toStopId": "ku-silver-jubilee-gate", "minutes": None, "source": SURVEY, "lastChecked": "2026-12-17" if (g, d) == ("ku-silver-jubilee-gate","dept-ubit") else None})

areas = [
 {"id": "area-gulshan-iqbal", "name": "Gulshan-e-Iqbal", "aliases": ["Gulshan", "Gulshan Block 13", "Gulshan Blk 13", "Gulshan Chowrangi"],
  "centreLat": 24.9246131, "centreLng": 67.0912849, "radiusM": 2500, "centreSource": "DAR Lab node gulshan_chowrangi"},
 {"id": "area-gulistan-e-jauhar", "name": "Gulistan-e-Jauhar", "aliases": ["Jauhar", "Johar", "Gulistan-e-Johar", "Jauhar Chowrangi", "Jauhar Mor"],
  "centreLat": 24.9175, "centreLng": 67.1300, "radiusM": 3000, "centreSource": "midpoint of DAR Lab Jauhar nodes; verify"},
 {"id": "area-nazimabad", "name": "Nazimabad", "aliases": ["Nazimabad No. 2", "Nazimabad Chowrangi", "Petrol Pump"],
  "centreLat": 24.905865, "centreLng": 67.0307183, "radiusM": 2500, "centreSource": "DAR Lab node nazimabad"},
]
constants = {"vehicleChangePenaltyMin": 5, "walkingMetresPerMin": 80, "maxWalkEdgeM": 500, "maxAccessWalkM": 1500,
             "maxOptions": 3, "staleIfLastCheckedOnOrBefore": "2024-12", "source": "Q-09 defaults; maxAccessWalkM is new (Recommendation); trip owner to confirm"}

def dump(name, obj):
    json.dump(obj, open(f"{OUT}/{name}", "w"), indent=2, ensure_ascii=False)
dump("stops.json", [{"id": k, "name": v[0], "lat": v[1], "lng": v[2], "type": v[3], "department": k.startswith("dept-"),
                    "coordSource": v[4], "verified": v[5]} for k, v in stops.items()])
dump("routes.json", routes); dump("walks.json", walks); dump("areas.json", areas); dump("constants.json", constants)
print(len(stops), "stops", len(routes), "routes", len(walks), "walks")
