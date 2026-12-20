"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import type { TripOption } from "../types";
import { modeBar, optionHeading } from "./format";
import { RouteLeg } from "./RouteLeg";

// TripOptionCard (S14): rank label, total minutes, fare, mode bar and, when selected, every leg (AC18).
// The selected option is the one drawn on the map; "Show legs" selects another.
export function TripOptionCard({ option, selected, onSelect }: { option: TripOption; selected: boolean; onSelect: () => void }) {
  const id = useId();
  const headingId = `${id}-h`;
  const legsId = `${id}-legs`;
  return (
    <article className={selected ? "kc-card kc-trip-opt is-selected" : "kc-card kc-trip-opt"} aria-labelledby={headingId}>
      <div className="kc-trip-opt-head">
        <div>
          <h3 id={headingId} className="kc-trip-opt-label">
            {optionHeading(option)}
          </h3>
          <p className="kc-trip-opt-total">{option.totalMinutes} min</p>
          <p className="kc-trip-opt-fare">{option.fare.note}</p>
        </div>
        {selected ? (
          <span className="kc-trip-opt-shown">Shown on the map</span>
        ) : (
          <Button size="sm" aria-expanded={false} aria-controls={legsId} aria-label={`Show legs for option ${option.rank}`} onClick={onSelect}>
            Show legs
          </Button>
        )}
      </div>
      <div className="kc-trip-bar" aria-hidden="true">
        {modeBar(option).map((s, i) => (
          <span key={i} className={`kc-trip-bar-${s.mode}`} style={{ flexGrow: s.grow }} />
        ))}
      </div>
      <div id={legsId}>
        {selected && (
          <ul className="kc-legs">
            {option.legs.map((l, i) => (
              <RouteLeg key={i} leg={l} />
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
