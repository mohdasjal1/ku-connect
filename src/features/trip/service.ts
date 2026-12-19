import "server-only";
import { planTrip } from "@/features/trip/engine";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { getTripGraph } from "@/server/trip/graph";
import type { PlanRequest, SavedRequest } from "./schemas";
import type { PlanResult } from "./types";

// Trip planner API logic (T-11, API_CONTRACTS §5). Planning is open to visitors (AC21); the saved home
// is read and written only for the signed-in owner and never appears in any other response (BR-018).

export async function listAreas(q?: string) {
  const { data } = await getTripGraph();
  const needle = q?.toLowerCase();
  const items = data.areas
    .filter((a) => !needle || [a.name, ...a.aliases].some((n) => n.toLowerCase().includes(needle)))
    .map((a) => ({ id: a.id, name: a.name }));
  return { items };
}

export async function listDestinations() {
  const [graph, departments] = await Promise.all([
    getTripGraph(),
    getDb().department.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const { stops, walks } = graph.data;
  const walked = new Set(walks.flatMap((w) => [w.fromStopId, w.toStopId]));
  const items = departments.map((d) => ({
    departmentId: d.id,
    name: d.name,
    hasWalkingData: stops.some((s) => s.type === "DEPARTMENT" && s.departmentId === d.id && walked.has(s.id)),
  }));
  return { items };
}

export async function plan(input: PlanRequest): Promise<PlanResult> {
  const graph = await getTripGraph();
  const department = await getDb().department.findUnique({ where: { id: input.departmentId }, select: { id: true } });
  if (!department) throw new ApiError(400, "VALIDATION", "Choose a department.", { departmentId: "Choose a department." });
  let from: { lat: number; lng: number };
  if ("areaId" in input.from) {
    const areaId = input.from.areaId;
    const area = graph.data.areas.find((a) => a.id === areaId);
    if (!area) throw new ApiError(422, "AREA_NOT_RECOGNIZED", "We don't recognise that area. Drop a pin on the map instead.");
    from = { lat: area.centreLat, lng: area.centreLng };
  } else from = { lat: input.from.lat, lng: input.from.lng };
  return planTrip(graph, { from, departmentId: input.departmentId, direction: input.direction });
}

/** BR-018: only the owner's own row, looked up by their session id. */
export async function getSaved(userId: string) {
  const row = await getDb().savedHome.findUnique({ where: { userId }, select: { lat: true, lng: true, label: true, departmentId: true } });
  return { home: row ? { lat: row.lat, lng: row.lng, label: row.label } : null, departmentId: row?.departmentId ?? null };
}

export async function putSaved(userId: string, input: SavedRequest) {
  if (input.departmentId) {
    const exists = await getDb().department.findUnique({ where: { id: input.departmentId }, select: { id: true } });
    if (!exists) throw new ApiError(400, "VALIDATION", "Choose a department.", { departmentId: "Choose a department." });
  }
  const data = { lat: input.lat, lng: input.lng, label: input.label ?? null, departmentId: input.departmentId ?? null };
  await getDb().savedHome.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  return getSaved(userId);
}

export async function deleteSaved(userId: string) {
  await getDb().savedHome.deleteMany({ where: { userId } });
}
