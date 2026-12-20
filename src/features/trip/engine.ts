import { TRIP, type TripConstants } from "./constants";
import type { Direction, Fare, GraphRoute, GraphStop, Leg, PlanInput, PlanResult, TripData, TripOption } from "./types";

// Trip planner engine (ARCHITECTURE §6, BR-017, BR-025, FR-027…029, D-218). Pure: no database, no clock
// unless given. The graph is built once per server instance (src/server/trip/graph.ts) and reused.
//
// Search graph: a stop node per Stop ("s:<id>"), a ride node per (route, direction, stop index)
// ("r:<route>:<dir>:<i>") and the home pin ("home"). Boarding a vehicle costs the change penalty, so
// Dijkstra prefers fewer vehicles; the first boarding's penalty is removed again when totals are shown
// (only changes between vehicles add time, BR-025).

export const NOT_COVERED = "We don't cover this area yet";
export const NO_WALKING_DATA = "Walking directions coming soon";
export const REVERSE_BUS_NOTE = "Direction assumed, not verified (Q-37)";
export const LONG_WALK_NOTE = "Long walk, estimate";
export const longWalkNotice = (minutes: number) => `Long walk to the first stop (about ${minutes} min).`;
export const ESTIMATE_WALK_SOURCE = "Estimate: straight-line distance x1.3 at 80 m/min, not surveyed";

type EdgeKind = "walk" | "board" | "ride" | "alight";
type Edge = {
  to: string;
  minutes: number;
  kind: EdgeKind;
  routeKey?: string;
  /** Walk edges: where the minutes come from. */
  walk?: { source: string; lastChecked: string; note?: string };
};
type RouteRun = { key: string; route: GraphRoute; reversed: boolean; stopIds: string[] };

export type TripGraph = {
  constants: TripConstants;
  data: TripData;
  stops: Map<string, GraphStop>;
  /** Built lazily per direction: the network a traveller can use that way. */
  adjacency: Record<Direction, Map<string, Edge[]> | undefined>;
  runs: Record<Direction, Map<string, RouteRun> | undefined>;
  /** "YYYY-MM" shown as lastChecked on computed walk estimates. */
  estimateMonth: string;
};

// ---------- helpers ----------

const R = 6371000;
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Walking minutes for a straight-line distance: x1.3 for street detours, at least 1 minute. */
export function walkMinutes(metres: number, c: TripConstants = TRIP): number {
  return Math.max(1, Math.ceil((metres * 1.3) / c.walkingMetresPerMin));
}

export const month = (d: Date) => d.toISOString().slice(0, 7);

/** BR-017 / BR-026: data checked in or before the cut-off month "may have changed". */
export function isStale(lastChecked: string, cutoff: string = TRIP.staleIfLastCheckedOnOrBefore): boolean {
  return lastChecked.slice(0, 7) <= cutoff;
}

/** "about Rs 50-80 (team to confirm)" → [50, 80]; text without a rupee amount → null. */
export function parseRs(fare: string | null): [number, number] | null {
  if (!fare) return null;
  const m = /Rs\.?\s*(\d+)(?:\s*[-–]\s*(\d+))?/i.exec(fare);
  if (!m) return null;
  const lo = Number(m[1]);
  return [lo, m[2] ? Number(m[2]) : lo];
}

/** Point pickup window for the direction: "Pickup 7:15-7:45 AM to KU; return from 1:30 PM." */
export function pickupWindowFor(text: string | null, direction: Direction): string | undefined {
  if (!text) return undefined;
  const parts = text.split(";").map((p) => p.trim());
  if (parts.length < 2) return text;
  // A trailing sentence after the last window ("… 1:30 PM. Mon-Fri.") applies to both directions.
  const [lastWindow, ...rest] = parts[parts.length - 1].split(/\.\s+/);
  parts[parts.length - 1] = lastWindow;
  const days = rest.join(". ").replace(/\.$/, "");
  const part = direction === "to_ku" ? parts.find((p) => /to KU/i.test(p)) : parts.find((p) => /return/i.test(p));
  if (!part) return text;
  const window = part.replace(/\.$/, "");
  const sentence = window.charAt(0).toUpperCase() + window.slice(1);
  return days ? `${sentence}, ${days}` : sentence;
}

// ---------- graph ----------

export function buildTripGraph(data: TripData, constants: TripConstants = TRIP, now: Date = new Date()): TripGraph {
  return {
    constants,
    data,
    stops: new Map(data.stops.map((s) => [s.id, s])),
    adjacency: { to_ku: undefined, to_home: undefined },
    runs: { to_ku: undefined, to_home: undefined },
    estimateMonth: month(now),
  };
}

function network(g: TripGraph, direction: Direction) {
  const cached = g.adjacency[direction];
  if (cached) return { adj: cached, runs: g.runs[direction]! };
  const c = g.constants;
  const adj = new Map<string, Edge[]>();
  const add = (from: string, e: Edge) => {
    const list = adj.get(from);
    if (list) list.push(e);
    else adj.set(from, [e]);
  };

  // Rides. Points run towards KU in the morning and back from 1:30 PM; buses both ways (Q-37, D-218).
  const runs = new Map<string, RouteRun>();
  for (const route of g.data.routes) {
    if (route.stops.length < 2) continue;
    const forward = { key: `${route.id}:f`, route, reversed: false, stopIds: route.stops.map((s) => s.stopId) };
    const backward = { key: `${route.id}:b`, route, reversed: true, stopIds: [...forward.stopIds].reverse() };
    const usable: RouteRun[] = [];
    if (route.mode === "POINT") usable.push(direction === "to_ku" ? forward : backward);
    else usable.push(...(c.busesBothWays ? [forward, backward] : [forward]));
    for (const run of usable) {
      runs.set(run.key, run);
      // Segment minutes: forward segment i-1 → i takes stops[i].minutesFromPrevious; backward uses the same segment.
      const seg = (i: number) => (run.reversed ? route.stops[route.stops.length - i].minutesFromPrevious : route.stops[i].minutesFromPrevious);
      run.stopIds.forEach((stopId, i) => {
        const node = `r:${run.key}:${i}`;
        if (i < run.stopIds.length - 1) {
          add(`s:${stopId}`, { to: node, minutes: c.vehicleChangePenaltyMin, kind: "board", routeKey: run.key });
          add(node, { to: `r:${run.key}:${i + 1}`, minutes: seg(i + 1), kind: "ride", routeKey: run.key });
        }
        if (i > 0) add(node, { to: `s:${stopId}`, minutes: 0, kind: "alight", routeKey: run.key });
      });
    }
  }

  // Walks from Walk rows (both ways). Between two non-department stops only under maxWalkEdgeM (BR-025);
  // walks to or from a department stop are exempt, as gate-to-department walks are 1-2 km (D-218).
  const seen = new Set<string>();
  for (const w of g.data.walks) {
    const a = g.stops.get(w.fromStopId);
    const b = g.stops.get(w.toStopId);
    if (!a || !b) continue;
    const departmentWalk = a.type === "DEPARTMENT" || b.type === "DEPARTMENT";
    if (!departmentWalk && distanceM(a, b) >= c.maxWalkEdgeM) continue;
    const walk = { source: w.source, lastChecked: month(w.lastChecked) };
    add(`s:${a.id}`, { to: `s:${b.id}`, minutes: w.minutes, kind: "walk", walk });
    add(`s:${b.id}`, { to: `s:${a.id}`, minutes: w.minutes, kind: "walk", walk });
    seen.add(`${a.id}|${b.id}`).add(`${b.id}|${a.id}`);
  }
  // Computed transfer walks between stops under maxWalkEdgeM (never to departments: those need a Walk row).
  const transferable = g.data.stops.filter((s) => s.type !== "DEPARTMENT");
  const estimate = { source: ESTIMATE_WALK_SOURCE, lastChecked: g.estimateMonth };
  for (const a of transferable)
    for (const b of transferable) {
      if (a.id === b.id || seen.has(`${a.id}|${b.id}`)) continue;
      const d = distanceM(a, b);
      if (d < c.maxWalkEdgeM) add(`s:${a.id}`, { to: `s:${b.id}`, minutes: walkMinutes(d, c), kind: "walk", walk: estimate });
    }

  g.adjacency[direction] = adj;
  g.runs[direction] = runs;
  return { adj, runs };
}

// ---------- search ----------

type Path = { nodes: string[]; edges: Edge[]; cost: number };

/** Dijkstra from `start` to the first node in `targets`, skipping excluded routes. Small graph: array queue. */
function shortest(adj: Map<string, Edge[]>, start: string, targets: Set<string>, excluded: Set<string>): Path | null {
  const dist = new Map<string, number>([[start, 0]]);
  const prev = new Map<string, { node: string; edge: Edge }>();
  const done = new Set<string>();
  const queue: [number, string][] = [[0, start]];
  while (queue.length) {
    let best = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][0] < queue[best][0]) best = i;
    const [d, node] = queue.splice(best, 1)[0];
    if (done.has(node)) continue;
    done.add(node);
    if (targets.has(node)) {
      const nodes = [node];
      const edges: Edge[] = [];
      for (let n = node; prev.has(n); ) {
        const p = prev.get(n)!;
        edges.unshift(p.edge);
        nodes.unshift(p.node);
        n = p.node;
      }
      return { nodes, edges, cost: d };
    }
    for (const e of adj.get(node) ?? []) {
      if (e.routeKey && excluded.has(e.routeKey.slice(0, -2))) continue;
      const nd = d + e.minutes;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, { node, edge: e });
        queue.push([nd, e.to]);
      }
    }
  }
  return null;
}

const routesOf = (p: Path) => [...new Set(p.edges.filter((e) => e.kind === "ride").map((e) => e.routeKey!.slice(0, -2)))];
const signature = (p: Path) => p.edges.filter((e) => e.kind === "board").map((e) => e.routeKey).join(">") || "walk";

/**
 * Paths with different vehicle sequences: the best path, then reruns excluding its routes (Recommendation).
 * Stops when `enough` says the paths found so far are enough (after merging same rides), or after 25 runs.
 */
function alternatives(adj: Map<string, Edge[]>, start: string, targets: Set<string>, enough: (paths: Path[]) => boolean): Path[] {
  const found = new Map<string, Path>();
  const tried = new Set<string>();
  const queue: Set<string>[] = [new Set()];
  let runs = 0;
  while (queue.length && runs < 25) {
    const excluded = queue.shift()!;
    const id = [...excluded].sort().join(",");
    if (tried.has(id)) continue;
    tried.add(id);
    runs++;
    const p = shortest(adj, start, targets, excluded);
    if (!p) continue;
    const sig = signature(p);
    if (!found.has(sig)) {
      found.set(sig, p);
      if (enough([...found.values()])) break;
    }
    for (const r of routesOf(p)) queue.push(new Set([...excluded, r]));
  }
  return [...found.values()];
}

// ---------- legs and options ----------

type Point = [number, number];

/** Consecutive equal points removed (boarding and alighting share their stop's position). */
function dedupPoints(points: Point[]): Point[] {
  return points.filter((pt, i) => i === 0 || pt[0] !== points[i - 1][0] || pt[1] !== points[i - 1][1]);
}

function toLegs(g: TripGraph, p: Path, runs: Map<string, RouteRun>, direction: Direction, homeLabel: string, at: (node: string) => Point): Leg[] {
  const name = (node: string) => (node === "home" ? homeLabel : g.stops.get(node.slice(2))?.name ?? node);
  const legs: Leg[] = [];
  let i = 0;
  while (i < p.edges.length) {
    const e = p.edges[i];
    if (e.kind === "board") {
      const run = runs.get(e.routeKey!)!;
      let j = i + 1;
      let minutes = 0;
      while (j < p.edges.length && p.edges[j].kind === "ride") minutes += p.edges[j++].minutes;
      // p.edges[j] is the alight edge; its target is the stop where this leg ends.
      const end = p.edges[j];
      const route = run.route;
      const lastChecked = month(route.lastChecked);
      const leg: Leg = {
        mode: route.mode === "POINT" ? "point" : route.mode === "CHINGCHI" ? "chingchi" : "bus",
        routeNumber: route.number,
        from: name(p.nodes[i]),
        to: name(end.to),
        minutes,
        source: route.source,
        lastChecked,
        stale: isStale(lastChecked, g.constants.staleIfLastCheckedOnOrBefore),
        // Map line (T-12): boarding stop, every stop ridden through, alighting stop.
        path: dedupPoints(p.nodes.slice(i, j + 2).map(at)),
      };
      if (route.fare) leg.fare = route.fare;
      if (route.mode === "POINT") leg.pickupWindow = pickupWindowFor(route.pickupWindow, direction);
      if (route.mode !== "POINT" && run.reversed) leg.note = REVERSE_BUS_NOTE;
      legs.push(leg);
      i = j + 1;
      continue;
    }
    // Walk edge: its own leg, so each walk keeps its own source (estimates never take a surveyed label).
    if (e.kind === "walk") {
      legs.push({
        mode: "walk",
        from: name(p.nodes[i]),
        to: name(e.to),
        minutes: e.minutes,
        source: e.walk!.source,
        lastChecked: e.walk!.lastChecked,
        stale: isStale(e.walk!.lastChecked, g.constants.staleIfLastCheckedOnOrBefore),
        ...(e.walk!.note ? { note: e.walk!.note } : {}),
        path: [at(p.nodes[i]), at(e.to)],
      });
    }
    i++;
  }
  return legs;
}

/**
 * Sum bus fares that give rupee amounts. Point fares stay "to be confirmed" in the note, never Rs 0: with no
 * priced leg the numbers are null. Walking only costs nothing (0/0).
 */
export function totalFare(legs: Leg[]): Fare {
  let minRs = 0;
  let maxRs = 0;
  let priced = 0;
  const unpriced: string[] = [];
  for (const l of legs) {
    if (l.mode === "walk") continue;
    const rs = parseRs(l.fare ?? null);
    if (rs) {
      minRs += rs[0];
      maxRs += rs[1];
      priced++;
    } else unpriced.push(l.mode === "point" ? "point fare to be confirmed" : `${l.routeNumber} fare not known`);
  }
  const pricedText = priced ? (minRs === maxRs ? `about Rs ${minRs}` : `about Rs ${minRs}-${maxRs}`) : "";
  const note = [pricedText, ...new Set(unpriced)].filter(Boolean).join(" + ") || "No fare (walking only)";
  if (!priced && unpriced.length) return { minRs: null, maxRs: null, note };
  return { minRs, maxRs, note };
}

/**
 * Options that ride the same stops with the same times on different route numbers (Point 6 and Point 9
 * share Gulshan Chowrangi to Silver Jubilee Gate) become one option: "Point 6 or Point 9". Only when every
 * leg also has the same note, source, last checked month, stale flag, pickup window and fare text, so no
 * detail is lost (D-218).
 */
export function mergeSameRide<O extends { legs: Leg[]; totalMinutes: number }>(options: O[]): O[] {
  const shape = (o: O) => o.legs.map((l) => [l.mode, l.from, l.to, l.minutes, l.note ?? "", l.source, l.lastChecked, l.stale, l.pickupWindow ?? "", l.fare ?? ""].join("|")).join(">");
  const groups = new Map<string, { option: O; names: string[][] }>();
  for (const o of options) {
    const k = shape(o);
    const seen = groups.get(k);
    if (!seen) {
      groups.set(k, { option: { ...o, legs: o.legs.map((l) => ({ ...l })) }, names: o.legs.map((l) => (l.routeNumber ? [l.routeNumber] : [])) });
      continue;
    }
    o.legs.forEach((l, i) => {
      if (l.routeNumber && !seen.names[i].includes(l.routeNumber)) seen.names[i].push(l.routeNumber);
    });
  }
  // Names: "Point 6 or Point 9"; more than two: "Point 1 or Point 2 +6 more" (#6).
  return [...groups.values()].map(({ option, names }) => {
    option.legs.forEach((l, i) => {
      const n = names[i];
      if (n.length) l.routeNumber = n.length > 2 ? `${n[0]} or ${n[1]} +${n.length - 2} more` : n.join(" or ");
    });
    return option;
  });
}

/** BR-025: by total minutes, then fewest changes; at most maxOptions; labels for the option cards (S14). */
export function rankOptions(options: Omit<TripOption, "rank" | "label">[], max: number = TRIP.maxOptions): TripOption[] {
  const sorted = [...options].sort((a, b) => a.totalMinutes - b.totalMinutes || a.changes - b.changes).slice(0, max);
  const first = sorted[0];
  return sorted.map((o, i) => {
    let label = "Alternative";
    if (i === 0) label = "Fastest";
    else if (o.changes < first.changes) label = "Fewer changes";
    else if (first.legs.some((l) => l.mode === "point") && !o.legs.some((l) => l.mode === "point")) label = "No point bus";
    return { ...o, rank: i + 1, label };
  });
}

// ---------- plan ----------

/** The seeded area that covers a pin (inside its radius), nearest centre first. */
export function coveringArea(g: TripGraph, pin: { lat: number; lng: number }) {
  return (
    g.data.areas
      .map((a) => ({ a, d: distanceM(pin, { lat: a.centreLat, lng: a.centreLng }) }))
      .filter((x) => x.d <= x.a.radiusM)
      .sort((x, y) => x.d - y.d)[0]?.a ?? null
  );
}

export function planTrip(g: TripGraph, input: PlanInput, homeLabel = "Home"): PlanResult {
  const c = g.constants;
  const { adj, runs } = network(g, input.direction);
  const gates = g.data.stops.filter((s) => s.type === "KU_GATE");
  const dept = g.data.stops.find((s) => s.type === "DEPARTMENT" && s.departmentId === input.departmentId);
  const deptWalks = dept ? (adj.get(`s:${dept.id}`) ?? []).filter((e) => e.kind === "walk") : [];
  const hasWalkingData = deptWalks.length > 0;

  // Gate walk for "not covered" (FR-029): the shortest Walk row between a gate and the department.
  let gateWalk: Leg | undefined;
  if (dept) {
    const best = deptWalks.filter((e) => g.stops.get(e.to.slice(2))?.type === "KU_GATE").sort((a, b) => a.minutes - b.minutes)[0];
    if (best) {
      const gate = g.stops.get(best.to.slice(2))!;
      const [from, to] = input.direction === "to_ku" ? [gate.name, dept.name] : [dept.name, gate.name];
      gateWalk = { mode: "walk", from, to, minutes: best.minutes, source: best.walk!.source, lastChecked: best.walk!.lastChecked, stale: isStale(best.walk!.lastChecked, c.staleIfLastCheckedOnOrBefore), path: input.direction === "to_ku" ? [[gate.lat, gate.lng], [dept.lat, dept.lng]] : [[dept.lat, dept.lng], [gate.lat, gate.lng]] };
    }
  }

  // Home pin ↔ nearby stops: straight line within maxAccessWalkM. If none, the 3 nearest within
  // maxFallbackWalkM with a long-walk notice; if none at all, the pin is not covered (D-218).
  const near = g.data.stops
    .filter((s) => s.type !== "DEPARTMENT")
    .map((s) => ({ s, d: distanceM(input.from, s) }))
    .sort((a, b) => a.d - b.d);
  const access = near.filter((x) => x.d <= c.maxAccessWalkM);
  const longWalk = !access.length;
  const homeStops = longWalk ? near.filter((x) => x.d <= c.maxFallbackWalkM).slice(0, 3) : access;

  if (!coveringArea(g, input.from) || !homeStops.length) {
    return { covered: false, hasWalkingData, options: [], ...(gateWalk ? { gateWalk } : {}), notice: NOT_COVERED };
  }
  const estimate = { source: ESTIMATE_WALK_SOURCE, lastChecked: g.estimateMonth };
  const homeWalk = longWalk ? { ...estimate, note: LONG_WALK_NOTE } : estimate;

  // KU end: the department if it has walking data, else any KU gate (FR-029).
  const kuNodes = hasWalkingData ? [`s:${dept!.id}`] : gates.map((s) => `s:${s.id}`);

  // Search graph for this request: the shared network plus home edges (copied lists, cache untouched).
  const local = new Map(adj);
  let start: string;
  let targets: Set<string>;
  if (input.direction === "to_ku") {
    local.set("home", homeStops.map(({ s, d }) => ({ to: `s:${s.id}`, minutes: walkMinutes(d, c), kind: "walk" as const, walk: homeWalk })));
    start = "home";
    targets = new Set(kuNodes);
  } else {
    for (const { s, d } of homeStops) local.set(`s:${s.id}`, [...(local.get(`s:${s.id}`) ?? []), { to: "home", minutes: walkMinutes(d, c), kind: "walk", walk: homeWalk }]);
    // Several possible KU starts (gates): a virtual start node reaching each at no cost.
    local.set("ku", kuNodes.map((n) => ({ to: n, minutes: 0, kind: "walk" as const, walk: estimate })));
    start = "ku";
    targets = new Set(["home"]);
  }

  const strip = (p: Path) => (start === "ku" ? { ...p, nodes: p.nodes.slice(1), edges: p.edges.slice(1) } : p);
  const toOption = (raw: Path) => {
    const p = strip(raw);
    const at = (n: string): Point => {
      const s = n === "home" ? input.from : n.startsWith("s:") ? g.stops.get(n.slice(2))! : g.stops.get(runs.get(n.split(":").slice(1, 3).join(":"))!.stopIds[Number(n.split(":")[3])])!;
      return [s.lat, s.lng];
    };
    const legs = toLegs(g, p, runs, input.direction, homeLabel, at);
    const vehicles = legs.filter((l) => l.mode !== "walk").length;
    const changes = Math.max(0, vehicles - 1);
    const totalMinutes = legs.reduce((n, l) => n + l.minutes, 0) + changes * c.vehicleChangePenaltyMin;
    return { totalMinutes, fare: totalFare(legs), changes, legs, path: dedupPoints(p.nodes.map(at)) };
  };
  // Keep searching until there are 3 times maxOptions different journeys after merging same rides, so
  // ranking can still pick the best 3 (#2: merging must not leave fewer options than exist).
  const merged = (paths: Path[]) => mergeSameRide(paths.map(toOption));
  const paths = alternatives(local, start, targets, (found) => merged(found).length >= c.maxOptions * 3);
  const options = merged(paths).map((o) => ({ ...o, fare: totalFare(o.legs) }));

  const ranked = rankOptions(options, c.maxOptions);
  // Long-walk minutes from the walk the fastest option really takes (home is its first or last leg).
  const homeLeg = ranked[0] && (input.direction === "to_ku" ? ranked[0].legs[0] : ranked[0].legs.at(-1));
  const longMinutes = homeLeg?.mode === "walk" ? homeLeg.minutes : walkMinutes(homeStops[0].d, c);
  const notices = [longWalk ? longWalkNotice(longMinutes) : "", hasWalkingData ? "" : NO_WALKING_DATA].filter(Boolean);
  const notice = notices.length ? notices.join(" ") : undefined;
  return { covered: true, hasWalkingData, options: ranked, ...(notice ? { notice } : {}) };
}
