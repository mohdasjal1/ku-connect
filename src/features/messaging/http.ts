import "server-only";
import type { z } from "zod";
import { fieldErrors } from "@/features/auth/schemas";
import { ApiError } from "@/server/errors";
import { idSchema } from "./schemas";

/** Validate input or throw 400 VALIDATION with the first message per field. */
export function parseOr400<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    throw new ApiError(400, "VALIDATION", Object.values(fields)[0] ?? "Check the highlighted fields.", fields);
  }
  return parsed.data;
}

/** A path id that is not a UUID can't exist: 404, like a missing row. */
export function pathId(value: string, what = "Conversation"): string {
  if (!idSchema.safeParse(value).success) throw new ApiError(404, "NOT_FOUND", `${what} not found.`);
  return value;
}

export const query = (request: Request) => Object.fromEntries(new URL(request.url).searchParams);
