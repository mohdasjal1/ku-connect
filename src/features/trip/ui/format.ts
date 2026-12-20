import type { Leg, LegMode, TripOption } from "../types";

// T-12: the words on S14 option cards and legs, kept apart from the components so they are easy to test.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];

/** "2024-10" → "Oct 2024" (the S14 reference writes "June 2025", "Dec 2026"). */
export function monthLabel(yyyyMm: string): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  return MONTHS[m - 1] ? `${MONTHS[m - 1]} ${y}` : yyyyMm;
}

/** BR-017: every leg names its source and when it was last checked. */
export function sourceLine(leg: Leg): string {
  return `${leg.source} · checked ${monthLabel(leg.lastChecked)}`;
}

/** "Option 1 · Fastest · 2 changes"; the engine's plain "Alternative" label is not shown. */
export function optionHeading(o: TripOption): string {
  const changes = o.changes === 0 ? "No changes" : o.changes === 1 ? "1 change" : `${o.changes} changes`;
  return [`Option ${o.rank}`, o.label === "Alternative" ? "" : o.label, changes].filter(Boolean).join(" · ");
}

export function legTitle(leg: Leg): string {
  switch (leg.mode) {
    case "chingchi":
      return `Chingchi to ${leg.to}`;
    case "bus":
      return `${leg.routeNumber} to ${leg.to}`;
    case "point":
      return `${leg.routeNumber}, ${leg.from} to ${leg.to}`;
    default:
      return `${leg.from} to ${leg.to}`;
  }
}

/** Second line: where to get on (bus, chingchi), pickup window (points), fare text. */
export function legDetail(leg: Leg): string {
  if (leg.mode === "walk") return "";
  const fare = leg.fare ? (leg.mode === "point" && !/^about|rs/i.test(leg.fare) ? `fare ${leg.fare}` : leg.fare) : "";
  const first = leg.mode === "point" ? leg.pickupWindow ?? "" : `Get on at ${leg.from}`;
  return [first, fare].filter(Boolean).join(" · ");
}

const KIND: Record<LegMode, string> = { walk: "Walk", chingchi: "Chingchi", bus: "Bus", point: "Point" };

/** The coloured plate: mode word and a name short enough for the 76 px plate ("6/9", "1/2 +6"). */
export function plate(leg: Leg): { kind: string; name: string } {
  if (leg.mode === "walk") return { kind: KIND.walk, name: `${leg.minutes} min` };
  const raw = leg.routeNumber ?? "";
  const more = raw.match(/ \+(\d+) more$/);
  const names = raw
    .replace(/ \+\d+ more$/, "")
    .split(" or ")
    .map((n) => n.replace(/^Point /, ""))
    .filter(Boolean);
  return { kind: KIND[leg.mode], name: names.join("/") + (more ? ` +${more[1]}` : "") };
}

/** The thin bar under the total: one segment per leg, as wide as its minutes. */
export function modeBar(o: TripOption): { mode: LegMode; grow: number }[] {
  return o.legs.map((l) => ({ mode: l.mode, grow: l.minutes }));
}
