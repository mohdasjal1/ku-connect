import "server-only";
import { buildTripGraph, type TripGraph } from "@/features/trip/engine";
import type { TripData } from "@/features/trip/types";
import { getDb } from "@/server/db";

// Trip graph cache (ARCHITECTURE §6): built once per server instance from the seeded tables and reused
// by every plan request. Trip data is seeded, not edited in Phase 1, so a deploy (new instance) is the
// only invalidation. A failed load is not cached, so the next request tries again.

let cached: Promise<TripGraph> | null = null;

export async function loadTripData(): Promise<TripData> {
  const db = getDb();
  const [stops, routes, walks, areas] = await Promise.all([
    db.stop.findMany({ select: { id: true, name: true, lat: true, lng: true, type: true, departmentId: true } }),
    db.route.findMany({
      select: {
        id: true,
        number: true,
        mode: true,
        source: true,
        lastChecked: true,
        fare: true,
        pickupWindow: true,
        stops: { select: { stopId: true, minutesFromPrevious: true }, orderBy: { order: "asc" } },
      },
    }),
    db.walk.findMany({ select: { fromStopId: true, toStopId: true, minutes: true, source: true, lastChecked: true } }),
    db.area.findMany({ select: { id: true, name: true, aliases: true, centreLat: true, centreLng: true, radiusM: true }, orderBy: { name: "asc" } }),
  ]);
  return { stops, routes, walks, areas };
}

export function getTripGraph(): Promise<TripGraph> {
  if (!cached) {
    cached = loadTripData().then(buildTripGraph);
    cached.catch(() => (cached = null));
  }
  return cached;
}

/** Tests only: drop the cached graph. */
export function resetTripGraphCache() {
  cached = null;
}
