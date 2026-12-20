"use client";

import { useRef, type KeyboardEvent } from "react";
import type { Direction } from "../types";

// Direction switch on S14 (SegmentedSwitch pattern, kc-seg): a radiogroup with a roving tabindex; arrow keys
// move the selection. main has a shared SegmentedSwitch (walls, T-06) with the same markup; once both are
// merged this can use it (noted in D-226).
const OPTIONS: { value: Direction; label: string }[] = [
  { value: "to_ku", label: "Home to KU" },
  { value: "to_home", label: "KU to home" },
];

export function DirectionSwitch({ value, onChange }: { value: Direction; onChange: (d: Direction) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + OPTIONS.length) % OPTIONS.length;
    onChange(OPTIONS[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className="kc-seg kc-seg-block" role="radiogroup" aria-label="Direction">
      {OPTIONS.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          className="kc-seg-option"
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
