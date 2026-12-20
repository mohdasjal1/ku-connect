import { plainDepartment } from "@/features/people/ui/BatchHeader";
import type { PostWall, Reply, WallAuthor, WallScope } from "../types";

// Formatting and ordering for the wall screens (S06, S08, S10). Pure, so the rules are unit-tested.

const OFFSET_MS = 5 * 60 * 60 * 1000; // Asia/Karachi, UTC+5, no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const karachiDay = (t: number) => Math.floor((t + OFFSET_MS) / DAY_MS);

/** Author line on the walls: "Pharmacy · PharmD 2027", or the batch only on the batch wall (S06). */
export function authorSub(author: WallAuthor, withDepartment: boolean): string {
  return [withDepartment ? author.department?.shortName : null, author.batch?.label].filter(Boolean).join(" · ");
}

/** Post and reply times as drawn: "now", "40m", "3h", "Yesterday", "2 days", then "3 Dec". */
export function postTime(iso: string, now: Date = new Date()): string {
  const t = new Date(iso).getTime();
  const days = karachiDay(now.getTime()) - karachiDay(t);
  if (days <= 0) {
    const mins = Math.floor((now.getTime() - t) / 60_000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h`;
  }
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days`;
  const d = new Date(t + OFFSET_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export type ReplyOrder = "top" | "newest";

/** S08 "Top / Newest". The accepted answer always comes first (S08 reference); children keep their order. */
export function sortReplies(replies: Reply[], order: ReplyOrder): Reply[] {
  const time = (r: Reply) => new Date(r.createdAt).getTime();
  return [...replies].sort((a, b) => {
    if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
    if (order === "top" && a.voteCount !== b.voteCount) return b.voteCount - a.voteCount;
    return order === "newest" ? time(b) - time(a) : time(a) - time(b);
  });
}

/** "Reply" on a reply-to-a-reply answers its parent: two levels only (BR-021, AC6). */
export function replyParentId(reply: Reply): string {
  return reply.parentReplyId ?? reply.id;
}

/** Splits text around case-insensitive matches of q, for the S10 search highlight (highlight-soft). */
export function highlightParts(text: string, q: string): { text: string; hit: boolean }[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [{ text, hit: false }];
  const parts: { text: string; hit: boolean }[] = [];
  const hay = text.toLowerCase();
  let at = 0;
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, at)) {
    if (i > at) parts.push({ text: text.slice(at, i), hit: false });
    parts.push({ text: text.slice(i, i + needle.length), hit: true });
    at = i + needle.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false });
  return parts;
}

export function wallHref(wall: { scope: WallScope; id: string | null }): string {
  if (wall.scope === "batch") return "/batch";
  if (wall.scope === "department") return `/walls/department/${wall.id}`;
  return "/walls";
}

/** S08 back link: "Computer Science wall", "General wall", "My batch wall". */
export function wallBackLabel(wall: PostWall): string {
  return wall.scope === "batch" ? "My batch wall" : `${plainDepartment(wall.name)} wall`;
}

/** Route ids are UUIDs; anything else is a 404 before any request. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
