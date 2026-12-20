// Trip planner seed (T-10): stops, routes, walks and areas from prisma/seed/trip/*.json.
// Sources and licences: docs/TRIP_DATA_SOURCES.md (DAR Lab data is CC BY 4.0, see NOTICE).
// Idempotent: ids are derived from the JSON ids, so running it again updates rows in place.
// It invents no values. The schema needs coordinates on every Stop, minutes on every RouteStop
// and minutes + a date on every Walk, so draft rows missing them are skipped and listed.
import { createHash } from "node:crypto";
import type { PrismaClient } from "../../src/generated/prisma/client";
import areasJson from "./trip/areas.json";
import routesJson from "./trip/routes.json";
import stopsJson from "./trip/stops.json";
import walksJson from "./trip/walks.json";

export type DraftStop = {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
  type: "GATE" | "BUS_STOP" | "POINT_STOP" | "DEPARTMENT";
  department: boolean;
  coordSource: string;
  verified: boolean;
};
export type DraftRouteStop = { stopId: string; order: number; minutesFromPrevious: number | null };
export type DraftRoute = {
  id: string;
  number: string;
  mode: "POINT" | "BUS";
  operator: string | null;
  source: string;
  lastChecked: string | null;
  fare: string | null;
  pickupWindow: string | null;
  minutesBasis: string;
  note: string | null;
  stops: DraftRouteStop[];
};
export type DraftWalk = { fromStopId: string; toStopId: string; minutes: number | null; source: string; lastChecked: string | null };
export type DraftArea = {
  id: string;
  name: string;
  aliases: string[];
  centreLat: number;
  centreLng: number;
  radiusM: number;
  centreSource: string;
};

export const DRAFT = {
  stops: stopsJson as DraftStop[],
  routes: routesJson as DraftRoute[],
  walks: walksJson as DraftWalk[],
  areas: areasJson as DraftArea[],
};

/** Draft stop type → schema StopType. */
export const STOP_TYPE = { GATE: "KU_GATE", BUS_STOP: "BUS_STOP", POINT_STOP: "POINT_STOP", DEPARTMENT: "DEPARTMENT" } as const;

/** Department stop id → seeded Department.name (prisma/seed-data.ts, Q-11). */
export const DEPARTMENT_BY_STOP: Record<string, string> = {
  "dept-ubit": "Computer Science (UBIT)",
  "dept-pharmacy": "Pharmacy",
  "dept-mass-comm": "Mass Communication",
  "dept-business-admin": "Business Administration",
  "dept-applied-physics": "Applied Physics",
};

/** Stable UUID (version 5 layout, SHA-1) for a JSON id, so re-runs hit the same rows. */
export function tripUuid(key: string): string {
  const h = createHash("sha1").update(`ku-connect:trip:${key}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

const day = (d: string) => new Date(`${d}T00:00:00Z`);

export type TripSeedPlan = {
  stops: { key: string; id: string; name: string; lat: number; lng: number; type: (typeof STOP_TYPE)[keyof typeof STOP_TYPE]; departmentName: string | null }[];
  routes: {
    key: string;
    id: string;
    number: string;
    mode: "POINT" | "BUS";
    operator: string | null;
    source: string;
    lastChecked: Date;
    fare: string | null;
    pickupWindow: string | null;
    stops: { stopId: string; order: number; minutesFromPrevious: number }[];
  }[];
  walks: { fromStopId: string; toStopId: string; minutes: number; source: string; lastChecked: Date }[];
  areas: { id: string; name: string; aliases: string[]; centreLat: number; centreLng: number; radiusM: number }[];
  skipped: string[];
};

/** Pure: turn the draft JSON into rows the schema accepts, listing everything left out. */
export function planTripSeed(draft = DRAFT): TripSeedPlan {
  const skipped: string[] = [];
  const seeded = new Map<string, string>(); // JSON stop id → uuid

  const stops: TripSeedPlan["stops"] = [];
  for (const s of draft.stops) {
    if (s.lat == null || s.lng == null) {
      skipped.push(`stop ${s.id}: no coordinates`);
      continue;
    }
    const id = tripUuid(`stop:${s.id}`);
    seeded.set(s.id, id);
    stops.push({ key: s.id, id, name: s.name, lat: s.lat, lng: s.lng, type: STOP_TYPE[s.type], departmentName: s.department ? (DEPARTMENT_BY_STOP[s.id] ?? null) : null });
  }

  const routes: TripSeedPlan["routes"] = [];
  for (const r of draft.routes) {
    if (!r.lastChecked) {
      skipped.push(`route ${r.id}: no lastChecked`);
      continue;
    }
    // Longest run of complete stops ending at the last stop (the KU end).
    const seq = r.stops;
    let start = seq.length - 1;
    if (start >= 0 && !seeded.has(seq[start].stopId)) start = seq.length;
    while (start > 0 && start < seq.length && seq[start].minutesFromPrevious != null && seeded.has(seq[start - 1].stopId)) start--;
    const kept = start < seq.length ? seq.slice(start) : [];
    const runStops = kept.length >= 2 ? kept : [];
    const dropped = seq.filter((rs) => !runStops.includes(rs)).map((rs) => rs.stopId);
    if (dropped.length) skipped.push(`route ${r.id}: stops left out ${dropped.join(", ")}${runStops.length ? "" : " (route seeded without stops)"}`);
    routes.push({
      key: r.id,
      id: tripUuid(`route:${r.id}`),
      number: r.number,
      mode: r.mode,
      operator: r.operator,
      source: r.source,
      lastChecked: day(r.lastChecked),
      fare: r.fare,
      pickupWindow: r.pickupWindow,
      stops: runStops.map((rs, i) => ({ stopId: seeded.get(rs.stopId)!, order: i + 1, minutesFromPrevious: i === 0 ? 0 : rs.minutesFromPrevious! })),
    });
  }

  const walks: TripSeedPlan["walks"] = [];
  for (const w of draft.walks) {
    const from = seeded.get(w.fromStopId);
    const to = seeded.get(w.toStopId);
    if (!from || !to || w.minutes == null || !w.lastChecked) {
      const why = !from || !to ? "stop not seeded" : "no minutes or date";
      skipped.push(`walk ${w.fromStopId} to ${w.toStopId}: ${why}`);
      continue;
    }
    walks.push({ fromStopId: from, toStopId: to, minutes: w.minutes, source: w.source, lastChecked: day(w.lastChecked) });
  }

  const areas = draft.areas.map((a) => ({
    id: tripUuid(`area:${a.id}`),
    name: a.name,
    aliases: a.aliases,
    centreLat: a.centreLat,
    centreLng: a.centreLng,
    radiusM: a.radiusM,
  }));

  return { stops, routes, walks, areas, skipped };
}

/** Write the plan. Safe to run again: upserts by derived id, and each route's stops are replaced. */
export async function seedTrip(prisma: PrismaClient, plan = planTripSeed()): Promise<TripSeedPlan> {
  const departments = await prisma.department.findMany({ select: { id: true, name: true } });
  const deptId = new Map(departments.map((d) => [d.name, d.id]));

  for (const s of plan.stops) {
    const departmentId = s.departmentName ? (deptId.get(s.departmentName) ?? null) : null;
    if (s.departmentName && !departmentId) throw new Error(`No seeded department "${s.departmentName}" for stop ${s.key}`);
    const data = { name: s.name, lat: s.lat, lng: s.lng, type: s.type, departmentId };
    await prisma.stop.upsert({ where: { id: s.id }, update: data, create: { id: s.id, ...data } });
  }

  for (const r of plan.routes) {
    const data = { number: r.number, mode: r.mode, operator: r.operator, source: r.source, lastChecked: r.lastChecked, fare: r.fare, pickupWindow: r.pickupWindow };
    await prisma.$transaction([
      prisma.route.upsert({ where: { id: r.id }, update: data, create: { id: r.id, ...data } }),
      prisma.routeStop.deleteMany({ where: { routeId: r.id } }),
      prisma.routeStop.createMany({ data: r.stops.map((rs) => ({ routeId: r.id, ...rs })) }),
    ]);
  }

  for (const w of plan.walks) {
    const data = { minutes: w.minutes, source: w.source, lastChecked: w.lastChecked };
    await prisma.walk.upsert({
      where: { fromStopId_toStopId: { fromStopId: w.fromStopId, toStopId: w.toStopId } },
      update: data,
      create: { fromStopId: w.fromStopId, toStopId: w.toStopId, ...data },
    });
  }

  for (const a of plan.areas) {
    const data = { aliases: a.aliases, centreLat: a.centreLat, centreLng: a.centreLng, radiusM: a.radiusM };
    await prisma.area.upsert({ where: { name: a.name }, update: data, create: { id: a.id, name: a.name, ...data } });
  }

  return plan;
}
