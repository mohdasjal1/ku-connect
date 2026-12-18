import type { ReactNode } from "react";

// Identity (design-system component, kc-id). Shows ONLY name and a sub line built from department and
// batch (BR-003). Avatar is two initials on green-soft, never a photo.

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Identity({ name, sub, trailing }: { name: string; sub?: ReactNode; trailing?: ReactNode }) {
  return (
    <span className="kc-id">
      <span className="kc-initials" aria-hidden="true">
        {initials(name)}
      </span>
      <span style={{ minWidth: 0 }}>
        <span className="kc-id-name" style={{ display: "block" }}>
          {name}
        </span>
        {sub ? (
          <span className="kc-id-sub" style={{ display: "block" }}>
            {sub}
          </span>
        ) : null}
      </span>
      {trailing}
    </span>
  );
}
