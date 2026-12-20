import type { AdminUserRow } from "../types";

// S20 display helpers. Dates in Asia/Karachi, like the rest of the app.

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });

/** "2026-12-01T…" → "1 Dec 2026". */
export const shortDate = (iso: string) => DATE.format(new Date(iso));

/** "Computer Science (UBIT)" → "Computer Science". */
export const plainDepartment = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");

/** "Applied Physics · BS 2026", or whatever part is known. */
export function departmentBatch(u: Pick<AdminUserRow, "department" | "batch">): string {
  return [u.department && plainDepartment(u.department.name), u.batch?.label].filter(Boolean).join(" · ") || "—";
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** { posts: 1, replies: 2 } → "3 (2 replies, 1 post)"; nothing → "None". */
export function reportsLine(r: { posts: number; replies: number }): string {
  const total = r.posts + r.replies;
  if (total === 0) return "None";
  const parts = [r.replies && plural(r.replies, "reply", "replies"), r.posts && plural(r.posts, "post")].filter(Boolean);
  return `${total} (${parts.join(", ")})`;
}

/** Status pill: Banned wins over reports; reports win over Active (S20 phone list). */
export function statusPill(u: Pick<AdminUserRow, "status" | "reportCount">): { label: string; tone: "ok" | "warn" | "danger" } {
  if (u.status === "banned") return { label: "Banned", tone: "danger" };
  if (u.reportCount > 0) return { label: plural(u.reportCount, "report"), tone: "warn" };
  return { label: "Active", tone: "ok" };
}
