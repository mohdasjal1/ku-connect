import { listDestinations } from "@/features/trip/service";
import { apiRoute } from "@/server/route";

// GET /api/trip/destinations → { items: [{ departmentId, name, hasWalkingData }] } (FR-026). Visitors allowed.
export const GET = apiRoute(async () => Response.json(await listDestinations()));
