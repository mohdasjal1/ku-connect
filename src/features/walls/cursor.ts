// Opaque paging cursors for wall lists (API_CONTRACTS conventions: `?cursor=<opaque>`).
// newest: keyset on (createdAt desc, id desc), stable while new posts arrive.
// top: offset, because the order (vote count) is computed and keyset paging over it is not stable anyway.

export type Cursor = { kind: "newest"; createdAt: string; id: string } | { kind: "top"; offset: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_OFFSET = 10_000;

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

/** null for anything that is not a cursor this API issued (the route turns that into 400). */
export function decodeCursor(raw: string): Cursor | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (v.kind === "newest") {
    if (typeof v.createdAt !== "string" || typeof v.id !== "string" || !UUID.test(v.id)) return null;
    const time = new Date(v.createdAt);
    if (Number.isNaN(time.getTime()) || time.toISOString() !== v.createdAt) return null;
    return { kind: "newest", createdAt: v.createdAt, id: v.id };
  }
  if (v.kind === "top") {
    const offset = v.offset;
    if (typeof offset !== "number" || !Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) return null;
    return { kind: "top", offset };
  }
  return null;
}
