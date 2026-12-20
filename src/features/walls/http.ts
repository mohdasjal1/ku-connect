import "server-only";
import type { z } from "zod";
import { fieldErrors } from "@/features/auth/schemas";
import { requireUser } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { listWall } from "./posts";
import { listQuerySchema } from "./schemas";

// Shared bits of the walls route handlers (step 2: parse and validate, CODING_STANDARDS).

/** Validate or throw 400 VALIDATION with one message per field. */
export function parseOrThrow<S extends z.ZodType>(schema: S, data: unknown, message = "Check the highlighted fields."): z.output<S> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(400, "VALIDATION", message, fieldErrors(parsed.error));
  return parsed.data;
}

/** GET /api/walls/{scope}/{scopeId?}/posts for both route files. */
export async function wallListResponse(request: Request, scope: string, scopeId: string | null): Promise<Response> {
  const viewer = await requireUser();
  const query = parseOrThrow(listQuerySchema, Object.fromEntries(new URL(request.url).searchParams), "Check the search and sort options.");
  return Response.json(await listWall(viewer, scope, scopeId, query));
}
