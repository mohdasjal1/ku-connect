import "server-only";
import { connection } from "next/server";
import { errorResponse } from "./errors";

// Wrappers every API route handler uses.
//
// Cache Components (next.config.ts) prerenders GET handlers that read no request data, and signals a
// bail-out by THROWING. `connection()` is therefore awaited first and outside the try/catch, so GET
// handlers always run per request (fresh DB data, env flags read at runtime) and the catch below never
// swallows Next.js's control-flow error.

type Handler<C> = (request: Request, context: C) => Promise<Response>;

export function apiRoute<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    await connection();
    try {
      return await handler(request, context);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

/** Parse a JSON body; malformed JSON becomes an empty object so schema validation reports the fields. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
