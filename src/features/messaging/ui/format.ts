// Time and name formatting for the inbox and chat. Times are stored in UTC and shown in Asia/Karachi
// (API_CONTRACTS conventions). Karachi is UTC+5 with no daylight saving, so day maths is plain offsets.

const OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Karachi wall-clock parts of an instant. */
function local(iso: string | Date) {
  const d = new Date(new Date(iso).getTime() + OFFSET_MS);
  return { day: Math.floor(d.getTime() / DAY_MS), weekday: d.getUTCDay(), date: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear(), h: d.getUTCHours(), m: d.getUTCMinutes() };
}

export function sameKarachiDay(a: string, b: string): boolean {
  return local(a).day === local(b).day;
}

/** S11 row time: "now", "2m", "1h", "Yesterday", "Mon", "1 Dec". */
export function listTime(iso: string, now: Date = new Date()): string {
  const t = local(iso);
  const n = local(now);
  if (t.day === n.day) {
    const mins = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h`;
  }
  if (n.day - t.day === 1) return "Yesterday";
  if (n.day - t.day < 7) return WEEKDAYS[t.weekday].slice(0, 3);
  return `${t.date} ${MONTHS[t.month]}`;
}

/** Thread separators and "Request accepted · Sunday": "Today", "Yesterday", "Sunday", "30 Nov 2026". */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const t = local(iso);
  const diff = local(now).day - t.day;
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1 && diff < 7) return WEEKDAYS[t.weekday];
  return `${t.date} ${MONTHS[t.month]} ${t.year}`;
}

/** "10:42 pm" (S12 "Request sent · 10:42 pm"). */
export function clockTime(iso: string): string {
  const { h, m } = local(iso);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Realtime rows carry Postgres `timestamp` text without a zone; the database stores UTC. */
export function parseDbTime(value: string): string {
  const v = value.replace(" ", "T").replace(/\+00(:00)?$/, "Z");
  return new Date(/Z$|[+-]\d\d:?\d\d$/.test(v) ? v : v + "Z").toISOString();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Identity sub line: "Pharmacy · PharmD 2027" (BR-003: department and batch only). */
export function subLine(u: { department: { shortName: string } | null; batch: { label: string } | null }): string {
  return [u.department?.shortName, u.batch?.label].filter(Boolean).join(" · ");
}
