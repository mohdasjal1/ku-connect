import type { HomePost, HomeRequests } from "./types";

// Copy helpers for Home (S05). Times follow the API convention: the UI shows them in Asia/Karachi.

const KARACHI = "Asia/Karachi";
const DAY_MS = 86_400_000;

const HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: KARACHI, hour: "numeric", hourCycle: "h23" });
const YMD = new Intl.DateTimeFormat("en-CA", { timeZone: KARACHI, year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" of the Karachi calendar day `d` falls on, as a UTC midnight timestamp. */
function karachiDay(d: Date): number {
  return Date.parse(`${YMD.format(d)}T00:00:00Z`);
}

export function greeting(now: Date = new Date()): string {
  const h = Number(HOUR.format(now));
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  return "Good evening";
}

/** Whole days from Karachi today to `start` (YYYY-MM-DD, Q-05). Null when unset or not a date. */
export function daysUntil(start: string | undefined, now: Date = new Date()): number | null {
  if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const target = Date.parse(`${start}T00:00:00Z`);
  if (Number.isNaN(target)) return null;
  return Math.round((target - karachiDay(now)) / DAY_MS);
}

/** Q-05: no start date configured (or it has passed) → no sentence. */
export function countdownSentence(days: number | null): string | null {
  if (days === null || days < 0) return null;
  if (days === 0) return "Classes start today.";
  if (days === 1) return "Classes start tomorrow.";
  return `Classes start in ${days} days.`;
}

/** memberCount includes the viewer. */
export function batchmatesSentence(memberCount: number | undefined): string | null {
  if (memberCount === undefined) return null;
  const others = memberCount - 1;
  if (others < 1) return null;
  return others === 1 ? "1 batchmate is already here." : `${others} batchmates are already here.`;
}

const who = (p: HomeRequests["people"][number]) => (p.department ? `${p.name} (${p.department})` : p.name);

/** "Sana Qureshi (Mass Comm) and Usman Raza (BBA) want to chat." */
export function requestsLine({ count, people }: HomeRequests): string {
  const named = people.slice(0, 2).map(who);
  if (named.length === 0) return `${count} ${count === 1 ? "person wants" : "people want"} to chat.`;
  if (count === 1) return `${named[0]} wants to chat.`;
  const rest = count - named.length;
  if (rest <= 0) return `${named.join(" and ")} want to chat.`;
  return `${named.join(", ")} and ${rest} ${rest === 1 ? "other" : "others"} want to chat.`;
}

/** Short age of a post: "just now", "25m", "2h", "yesterday", "4 days". */
export function ago(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const ms = now.getTime() - then.getTime();
  if (ms < 60_000) return "just now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m`;
  if (ms < DAY_MS) return `${Math.floor(ms / 3_600_000)}h`;
  const days = Math.max(1, Math.round((karachiDay(now) - karachiDay(then)) / DAY_MS));
  return days === 1 ? "yesterday" : `${days} days`;
}

export function postMeta(p: HomePost, now: Date = new Date()): string {
  const replies = p.replyCount === 0 ? "No replies yet" : `${p.replyCount} ${p.replyCount === 1 ? "reply" : "replies"}`;
  return [p.authorName, p.answered ? "Answered" : null, replies, ago(p.createdAt, now)].filter(Boolean).join(" · ");
}

const DATE_LINE = new Intl.DateTimeFormat("en-GB", { timeZone: KARACHI, weekday: "long", day: "numeric", month: "long" });

/** "Saturday, 19 December" in Karachi. */
export function dateLine(now: Date = new Date()): string {
  const parts = DATE_LINE.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")}, ${get("day")} ${get("month")}`;
}

/** "Ayesha, Usman and 40 others" from the first names shown and the total of other members. */
export function matesLine(names: string[], others: number): string {
  const first = names.slice(0, 2).map((n) => n.trim().split(/\s+/)[0]);
  if (first.length === 0) return others === 1 ? "1 batchmate" : `${others} batchmates`;
  const rest = others - first.length;
  if (rest <= 0) return first.join(" and ");
  return `${first.join(", ")} and ${rest} ${rest === 1 ? "other" : "others"}`;
}
