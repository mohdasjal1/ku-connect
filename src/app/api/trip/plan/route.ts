import { parseOr400 } from "@/features/messaging/http";
import { planSchema } from "@/features/trip/schemas";
import { plan } from "@/features/trip/service";
import { apiRoute, readJson } from "@/server/route";

// POST /api/trip/plan { from: { areaId } | { lat, lng }, departmentId, direction } → PlanResult
// (FR-027…029, AC18–AC20). Visitors allowed (AC21); nothing about the request is stored.
export const POST = apiRoute(async (request) => Response.json(await plan(parseOr400(planSchema, await readJson(request)))));
