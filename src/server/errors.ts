import "server-only";

// Error body and codes from docs/API_CONTRACTS.md "Conventions".
export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "BANNED"
  | "NO_ACCESS"
  | "NOT_FOUND"
  | "CONFLICT"
  | "EMAIL_TAKEN"
  | "VOUCHER_TYPE"
  | "VOUCHER_SIZE"
  | "RULE"
  | "SERVER_ERROR";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }

  toResponse(): Response {
    const error: { code: ErrorCode; message: string; fields?: Record<string, string> } = {
      code: this.code,
      message: this.message,
    };
    if (this.fields) error.fields = this.fields;
    return Response.json({ error }, { status: this.status });
  }
}

/** Turn any thrown value into a client-safe response. Unknown errors never expose details (CODING_STANDARDS). */
export function errorResponse(e: unknown): Response {
  if (e instanceof ApiError) return e.toResponse();
  console.error("Unhandled API error:", e instanceof Error ? e.name : typeof e);
  return new ApiError(500, "SERVER_ERROR", "Something went wrong. Please try again.").toResponse();
}
