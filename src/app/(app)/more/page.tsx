import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { MORE_LINKS, SOON_FEATURES } from "@/features/shell/nav";

// S18 More (FR-040, AC25): built links, then the six coming-soon modules, then the not-official note.
export const metadata: Metadata = { title: "More · KU Connect" };

export default function MorePage() {
  return (
    <div className="kc-page kc-page-more">
      <h1 className="kc-page-h1">More</h1>
      <ul className="kc-more-links">
        {MORE_LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="kc-card kc-more-link">
              <span className="kc-more-icon">
                <Icon name={l.icon} size={24} />
              </span>
              <span className="kc-more-text">
                <b>{l.label}</b>
                <span>{l.line}</span>
              </span>
              <Icon name="chevron" />
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="kc-h2">Coming soon</h2>
      <p className="kc-meta">We&apos;re building these after the first release.</p>
      <ul className="kc-soon-grid">
        {SOON_FEATURES.map((f) => (
          <li key={f.slug}>
            <Link href={`/soon/${f.slug}`} className="kc-soon-card">
              <span className="kc-soon-card-head">
                <b>{f.title}</b>
                <span className="kc-soon-tag">Soon</span>
              </span>
              <p>{f.line}</p>
            </Link>
          </li>
        ))}
      </ul>
      <p className="kc-meta">KU Connect is a student project, not an official University of Karachi service.</p>
    </div>
  );
}
