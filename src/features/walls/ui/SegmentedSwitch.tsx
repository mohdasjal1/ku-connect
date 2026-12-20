"use client";

import { useRef, type KeyboardEvent } from "react";

// SegmentedSwitch (design-system component, T-01 piece built in T-06): sort Newest / Most upvoted on
// S06/S10, Top / Newest on S08. A radiogroup with a roving tabindex; arrow keys move the selection
// (INTERACTION_GUIDELINES "Keyboard and focus").

export type SwitchOption<V extends string> = { value: V; label: string };

export function SegmentedSwitch<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly SwitchOption<V>[];
  value: V;
  onChange: (value: V) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div className="kc-seg" role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="kc-seg-option"
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
