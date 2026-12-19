import { parseOr400, query } from "@/features/messaging/http";
import { areasQuerySchema } from "@/features/trip/schemas";
import { listAreas } from "@/features/trip/service";
import { apiRoute } from "@/server/route";

// GET /api/trip/areas?q= → { items: [{ id, name }] } (FR-026). Visitors allowed: no session needed.
export const GET = apiRoute(async (request) => Response.json(await listAreas(parseOr400(areasQuerySchema, query(request)).q)));
