import { z } from "zod";

// Request validation for the trip planner API (API_CONTRACTS §5).

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const lat = z.number("Pick a point on the map.").min(-90, "Pick a point on the map.").max(90, "Pick a point on the map.");
const lng = z.number("Pick a point on the map.").min(-180, "Pick a point on the map.").max(180, "Pick a point on the map.");

export const areasQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(80, "Search is too long.").optional()),
});

export const planSchema = z.object({
  from: z.union([z.object({ areaId: z.uuid("Choose an area from the list, or drop a pin.") }), z.object({ lat, lng })], "Choose an area or drop a pin."),
  departmentId: z.uuid("Choose a department."),
  direction: z.enum(["to_ku", "to_home"], "Choose a direction."),
});

export const savedSchema = z.object({
  lat,
  lng,
  label: z.preprocess(emptyToUndefined, z.string().trim().max(80, "Label is too long.").optional()),
  departmentId: z.preprocess(emptyToUndefined, z.uuid("Choose a department.").optional()),
});

export type PlanRequest = z.infer<typeof planSchema>;
export type SavedRequest = z.infer<typeof savedSchema>;
