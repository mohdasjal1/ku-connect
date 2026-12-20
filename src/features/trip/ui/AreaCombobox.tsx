"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api-client";

// S14 "From": area search with suggestions (ARIA 1.2 combobox with a listbox) and a "Drop a pin" button.
// Suggestions come from GET /api/trip/areas?q=, which also matches aliases ("Johar"). Enter on text that
// matches no area reports it as not recognized, so the page can ask for a pin (FR-029, Q-06f).

export type AreaItem = { id: string; name: string };

export function AreaCombobox({
  value,
  onText,
  onPick,
  onUnrecognized,
  onDropPin,
  pinMode,
}: {
  value: string;
  onText: (text: string) => void;
  onPick: (area: AreaItem) => void;
  onUnrecognized: (text: string) => void;
  onDropPin: () => void;
  pinMode: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [items, setItems] = useState<AreaItem[]>([]);
  const [active, setActive] = useState(-1);
  const [closed, setClosed] = useState(false);
  const picked = useRef<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const q = value.trim();
    if (!q || q === picked.current) {
      setItems([]);
      return;
    }
    setClosed(false);
    const mine = ++seq.current;
    const t = setTimeout(() => {
      void api<{ items: AreaItem[] }>(`/api/trip/areas?q=${encodeURIComponent(q)}`).then((r) => {
        if (mine !== seq.current) return;
        setItems(r.ok ? r.data.items : []);
        setActive(-1);
      });
    }, 150);
    return () => clearTimeout(t);
  }, [value]);

  const open = !closed && items.length > 0;

  const pick = (a: AreaItem) => {
    picked.current = a.name;
    setClosed(true);
    setItems([]);
    onPick(a);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      setClosed(false);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const text = value.trim();
      if (!text) return;
      const exact = items.find((a) => a.name.toLowerCase() === text.toLowerCase());
      const choice = open && active >= 0 ? items[active] : exact ?? (items.length ? items[0] : null);
      if (choice) pick(choice);
      else if (text !== picked.current) onUnrecognized(text);
    } else if (e.key === "Escape") {
      setClosed(true);
    }
  };

  return (
    <div className="kc-field kc-trip-from-field">
      <label htmlFor={`${id}-input`}>From</label>
      <div className="kc-trip-from">
        <Icon name="pin" size={20} />
        <input
          id={`${id}-input`}
          className="kc-trip-from-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder="Type an area, like Gulshan Block 13"
          value={value}
          onChange={(e) => {
            picked.current = null;
            onText(e.target.value);
          }}
          onKeyDown={onKey}
          onBlur={() => setTimeout(() => setClosed(true), 150)}
        />
        <button type="button" className="kc-trip-pin-btn" aria-pressed={pinMode} onClick={onDropPin}>
          Drop a pin
        </button>
      </div>
      <ul id={listId} role="listbox" aria-label="Areas" className="kc-trip-suggest" hidden={!open}>
        {open &&
          items.map((a, i) => (
            <li
              key={a.id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className="kc-trip-suggest-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(a)}
            >
              {a.name}
            </li>
          ))}
      </ul>
    </div>
  );
}
