import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

// StateBlock (design-system component, kc-state): icon in a circle, a title, one line, actions.
// Used by empty states, S19 coming soon, S23 errors and S25 no access.

export function StateBlock({
  icon,
  title,
  line,
  actions,
  code,
  tone = "green",
  headingLevel = 1,
}: {
  icon: IconName;
  title: string;
  line: ReactNode;
  actions?: ReactNode;
  /** Big faded number behind the icon on S23 ("404", "500"). */
  code?: string;
  /** green = green-soft circle (default); plain = raised circle with green icon (S23); warn = raised circle, brick icon (offline). */
  tone?: "green" | "plain" | "warn";
  headingLevel?: 1 | 2;
}) {
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <section className="kc-state kc-state-page">
      <div className={code ? "kc-state-art kc-state-art-code" : "kc-state-art"}>
        {code && (
          // Decorative (the title says what happened): drawn by CSS from data-code, so it isn't page text.
          <span className="kc-state-code" data-code={code} aria-hidden="true" />
        )}
        <span className={`kc-state-icon kc-state-icon-${tone}`}>
          <Icon name={icon} size={28} />
        </span>
      </div>
      <H className="kc-state-title">
        {title}
      </H>
      <p>{line}</p>
      {actions && <div className="kc-state-actions">{actions}</div>}
    </section>
  );
}
