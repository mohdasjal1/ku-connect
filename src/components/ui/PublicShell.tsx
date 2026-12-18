import Link from "next/link";
import type { ReactNode } from "react";

// Public screen shell (Navigation, visitor variant; design/NAVIGATION_MAP.md): wordmark + one link in the
// header, no tab bar or sidebar, disclaimer footer (DESIGN_SYSTEM §1).
export function PublicShell({
  action,
  actionLead,
  leadOnPhone = true,
  children,
}: {
  action?: ReactNode;
  actionLead?: ReactNode;
  /** Long lead text ("Already have an account?") is hidden on narrow phones, as in the S03 reference. */
  leadOnPhone?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="kc-public">
      <header className="kc-public-bar">
        <div className="kc-public-inner">
          {/* Accessible name = the visible wordmark text (WCAG 2.5.3 label in name); no aria-label override. */}
          <Link href="/" className="kc-wordmark">
            KU<span>Connect</span>
          </Link>
          {action ? (
            <span className="kc-meta">
              {actionLead && <span className={leadOnPhone ? "kc-public-lead" : "kc-public-lead kc-public-lead-wide"}>{actionLead}</span>}
              {action}
            </span>
          ) : null}
        </div>
      </header>
      <main className="kc-public-main">{children}</main>
      <footer className="kc-public-foot">
        <div className="kc-public-inner">A student project, not an official University of Karachi service.</div>
      </footer>
    </div>
  );
}
