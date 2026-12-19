import type { HomeTrip, TripLegMode } from "../types";

// Mini route map for the Home trip card (T-13, D-220). A schematic, not a street map: the route runs
// from the home pin (bottom left) to the department (top right), one coloured segment per leg, its
// length shared by minutes, with a stop dot where the vehicle changes. Inline SVG and tokens only, so
// no map library or tile requests (the real map with Leaflet is S14, T-12).

const W = 320;
const H = 132;
const START = { x: 30, y: 100 };
const END = { x: 290, y: 34 };

const STROKE: Record<TripLegMode, string> = {
  chingchi: "var(--chingchi)",
  bus: "var(--bus)",
  point: "var(--green)",
  walk: "var(--walk)",
};

type Pt = { x: number; y: number };

/** Stop positions: x by cumulative minutes, y climbing from home to KU with a gentle zigzag. */
export function routePoints(minutes: number[]): Pt[] {
  const total = minutes.reduce((a, b) => a + b, 0) || 1;
  const pts: Pt[] = [START];
  let acc = 0;
  minutes.forEach((m, i) => {
    acc += m;
    const f = acc / total;
    const last = i === minutes.length - 1;
    const wiggle = last ? 0 : (i % 2 === 0 ? -14 : 12);
    pts.push({ x: START.x + (END.x - START.x) * f, y: START.y + (END.y - START.y) * f + wiggle });
  });
  return pts;
}

/** A soft curve between two stops (quadratic, control point pushed off the straight line). */
function segment(a: Pt, b: Pt, bend: number): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

const MODE_WORD: Record<TripLegMode, string> = { chingchi: "chingchi", bus: "bus", point: "point", walk: "walk" };

export function RouteMap({ trip }: { trip: HomeTrip }) {
  const pts = routePoints(trip.legs.map((l) => l.minutes));
  const modes = trip.legs.map((l) => (l.mode === "walk" ? "walk" : `${MODE_WORD[l.mode]} ${l.label}`));
  const label = `Route map: ${trip.fromLabel} to ${trip.toLabel} by ${modes.join(", then ")}.`;
  return (
    <figure className="kc-home-map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        {/* Background: paper, a faint street grid, the campus as a soft green block. */}
        <defs>
          <pattern id="kc-map-grid" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
            <path d="M22 0H0V22" fill="none" stroke="var(--line)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} rx="12" fill="var(--paper)" />
        <rect width={W} height={H} rx="12" fill="url(#kc-map-grid)" opacity=".7" />
        <path d="M-10 70 C 80 52, 150 112, 330 58" fill="none" stroke="var(--paper-sunk)" strokeWidth="9" strokeLinecap="round" />
        <rect x={END.x - 36} y={END.y - 26} width="62" height="48" rx="14" fill="var(--green-soft)" />
        <text x={END.x - 30} y={END.y + 18} className="kc-home-map-campus">
          KU
        </text>

        {/* The route: one segment per leg; walking is dashed. */}
        {trip.legs.map((leg, i) => (
          <path
            key={i}
            d={segment(pts[i], pts[i + 1], i % 2 === 0 ? 10 : -10)}
            fill="none"
            stroke={STROKE[leg.mode]}
            strokeWidth={leg.mode === "walk" ? 3 : 4.5}
            strokeLinecap="round"
            strokeDasharray={leg.mode === "walk" ? "2 6" : undefined}
          />
        ))}

        {/* Change points between legs. */}
        {pts.slice(1, -1).map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4.5" fill="var(--paper-raised)" stroke="var(--ink)" strokeWidth="2" />
        ))}

        {/* Home pin and destination flag. */}
        <g transform={`translate(${START.x} ${START.y})`}>
          <circle r="9" fill="var(--highlight)" stroke="var(--ink)" strokeWidth="2" />
          <circle r="3" fill="var(--ink)" />
        </g>
        <g transform={`translate(${END.x} ${END.y})`}>
          <circle r="10" fill="var(--green)" stroke="var(--paper-raised)" strokeWidth="3" />
          <path d="M-3.5 -4.5V5M-3.5 -4.5H4L2 -1.5L4 1.5H-3.5" fill="none" stroke="var(--on-green)" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      </svg>
      <figcaption className="kc-home-map-ends" aria-hidden="true">
        <span>
          <i className="kc-home-map-dot kc-home-map-dot-home" />
          {trip.fromLabel}
        </span>
        <span>
          {trip.toLabel}
          <i className="kc-home-map-dot kc-home-map-dot-ku" />
        </span>
      </figcaption>
    </figure>
  );
}
