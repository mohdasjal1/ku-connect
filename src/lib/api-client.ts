// Browser-side helper for calling the app's own API routes (Hybrid C: the browser talks to /api only).
// Normalises the error body { error: { code, message, fields } } (docs/API_CONTRACTS.md conventions).

export type ApiFailure = { code: string; message: string; fields?: Record<string, string> };
export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: ApiFailure };

const NETWORK: ApiFailure = { code: "NETWORK", message: "We couldn't reach KU Connect. Check your connection and try again." };

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<ApiResult<T>> {
  const { json, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (json !== undefined) headers.set("content-type", "application/json");
  let res: Response;
  try {
    res = await fetch(path, { ...rest, headers, body: json !== undefined ? JSON.stringify(json) : rest.body, credentials: "same-origin" });
  } catch {
    return { ok: false, status: 0, error: NETWORK };
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (res.ok) return { ok: true, status: res.status, data: body as T };
  const err = (body as { error?: ApiFailure } | null)?.error;
  return {
    ok: false,
    status: res.status,
    error: err?.code ? err : { code: "SERVER_ERROR", message: "Something went wrong on our side. Please try again." },
  };
}
