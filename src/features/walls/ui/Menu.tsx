"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

// Menu (overflow ⋯, design-system component; T-06). S08 post and reply options: Edit / Delete (own,
// Delete disabled with its reason when the post has an accepted answer, BR-012) or Report (others).
// Button with aria-haspopup="menu"; arrow keys move between items; Escape or an outside click closes.

export type MenuItem = {
  label: string;
  icon?: IconName;
  onSelect?: () => void;
  disabled?: boolean;
  /** Shown beside a disabled item ("Has accepted answer"). */
  reason?: string;
  danger?: boolean;
};

export function Menu({ label, items, className }: { label: string; items: MenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current.find((el) => el && el.getAttribute("aria-disabled") !== "true")?.focus();
    const away = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      return close();
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const els = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const at = els.indexOf(document.activeElement as HTMLButtonElement);
    els[(at + step + els.length) % els.length]?.focus();
  };

  return (
    <div className={`kc-menu ${className ?? ""}`} ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className="kc-icon-btn kc-menu-trigger"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="dots" size={20} />
      </button>
      {open && (
        <div className="kc-menu-pop" role="menu" aria-label={label} onKeyDown={onKey}>
          {items.map((item, i) => (
            <button
              key={item.label}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              aria-disabled={item.disabled || undefined}
              className={`kc-menu-item kc-menu-item-row${item.danger && !item.disabled ? " kc-menu-danger" : ""}`}
              onClick={() => {
                if (item.disabled) return;
                close();
                item.onSelect?.();
              }}
            >
              {item.icon && <Icon name={item.icon} size={18} />}
              <span>{item.label}</span>
              {item.disabled && item.reason && <span className="kc-menu-reason">{item.reason}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
