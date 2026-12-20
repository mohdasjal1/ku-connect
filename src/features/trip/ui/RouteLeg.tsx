import type { Leg } from "../types";
import { legDetail, legTitle, plate, sourceLine } from "./format";

// RouteLeg (design-system component, kc-leg): plate, instruction, detail, source line, minutes.
// The source line is always shown; "may have changed" only for stale data (BR-017, AC19).
export function RouteLeg({ leg }: { leg: Leg }) {
  const p = plate(leg);
  const detail = legDetail(leg);
  return (
    <li className="kc-leg">
      <span className={`kc-plate kc-plate-${leg.mode}`}>
        <small>{p.kind}</small>
        {p.name}
      </span>
      <div>
        <div className="kc-leg-what">{legTitle(leg)}</div>
        {detail && <div>{detail}</div>}
        {leg.note && <div className="kc-leg-note">{leg.note}</div>}
        <div className="kc-leg-src">
          {sourceLine(leg)}
          {leg.stale && (
            <>
              {" · "}
              <span className="kc-stale">may have changed</span>
            </>
          )}
        </div>
      </div>
      <span className="kc-leg-min">{leg.minutes} min</span>
    </li>
  );
}
