"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { hardNavigate } from "@/features/auth/ui/navigate";
import { MORE_LINKS, PRIMARY_NAV, SOON_FEATURES, activeTab, pageTitle } from "@/features/shell/nav";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import { StateBlock } from "./StateBlock";

// App shell (Navigation component, design/NAVIGATION_MAP.md, S18/S19/S23 references):
// below 960 px a top bar (wordmark + Messages badge) and a bottom tab bar; from 960 px a sidebar with the
// five destinations, the "More" group and the not-official note, and a top bar with the page title,
// Messages badge and avatar. Visitors (Q-06c default) get the public header and no tab bar.

const ADMIN_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin/users", label: "Users", icon: "user" },
  { href: "/admin/reports", label: "Reports", icon: "alert" },
  { href: "/admin/guide", label: "Guide pages", icon: "book" },
];

async function logOut() {
  await api("/api/auth/logout", { method: "POST" });
  hardNavigate("/login");
}

function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

const COLLAPSE_KEY = "kc-sidebar-collapsed";

/** Desktop sidebar collapsed to icons (D-217). Remembered in this browser; starts expanded until read. */
function useCollapsed(): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved choice after hydration
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);
  const toggle = useCallback(() => {
    setCollapsed((c) => {
      window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  }, []);
  return [collapsed, toggle];
}

function MessagesButton({ count }: { count: number }) {
  const label = count > 0 ? `Messages, ${count} new ${count === 1 ? "request" : "requests"}` : "Messages";
  return (
    <Link href="/messages" className="kc-icon-btn" aria-label={label}>
      <Icon name="msg" size={22} />
      {count > 0 && (
        <span className="kc-badge" aria-hidden="true">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

function OfflineState() {
  return (
    <StateBlock
      tone="warn"
      icon="wifi"
      title="You're offline"
      line="Check your mobile data or Wi-Fi. Anything you were typing is still here."
      actions={
        <button type="button" className="kc-btn kc-btn-primary" onClick={() => navigator.onLine && window.location.reload()}>
          Try again
        </button>
      }
    />
  );
}

/** Public top bar (S01): Plan a trip, First things first, Log in, Sign up. Also used by the landing page. */
export function VisitorHeader() {
  return (
    <>
      <a href="#main" className="kc-skip">
        Skip to content
      </a>
      <header className="kc-public-bar">
        <div className="kc-public-inner">
          <Link href="/" className="kc-wordmark">
            KU<span>Connect</span>
          </Link>
          <nav aria-label="Main" className="kc-visitor-nav">
            <Link href="/trip" className="kc-visitor-link">
              Plan a trip
            </Link>
            <Link href="/guide" className="kc-visitor-link">
              First things first
            </Link>
            <Link href="/login" className="kc-btn kc-btn-sm">
              Log in
            </Link>
            <Link href="/signup" className="kc-btn kc-btn-sm kc-btn-primary">
              Sign up
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

/** Visitors on shared pages (Trip, First things first, 404) get the public header and no tab bar. */
function VisitorShell({ children }: { children: ReactNode }) {
  return (
    <div className="kc-public">
      <VisitorHeader />
      <main id="main" className="kc-public-main">
        {children}
      </main>
      <footer className="kc-public-foot">
        <div className="kc-public-inner">A student project, not an official University of Karachi service.</div>
      </footer>
    </div>
  );
}
/**
 * Reads the pathname inside its own Suspense boundary. With Cache Components, usePathname suspends on
 * routes with unknown dynamic params (/messages/[id]); only the active-link parts wait, never the page.
 */
function WithPath({ children }: { children: (pathname: string | null) => ReactNode }) {
  return (
    <Suspense fallback={children(null)}>
      <PathReader>{children}</PathReader>
    </Suspense>
  );
}

function PathReader({ children }: { children: (pathname: string) => ReactNode }) {
  return children(usePathname() ?? "/");
}

const current = (on: boolean) => (on ? { "aria-current": "page" as const } : {});

function SideNav({ pathname, admin }: { pathname: string | null; admin: boolean }) {
  const p = pathname ?? "";
  const tab = activeTab(p);
  if (admin) {
    return (
      <nav aria-label="Admin">
        {ADMIN_NAV.map((item) => (
          <Link key={item.href} href={item.href} className="kc-side-link" title={item.label} {...current(isUnder(p, item.href))}>
            <Icon name={item.icon} size={22} />
            <span className="kc-side-label">{item.label}</span>
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <>
      <nav aria-label="Main">
        {PRIMARY_NAV.map((item) => (
          <Link key={item.href} href={item.href} className="kc-side-link" title={item.label} {...current(tab === item.href)}>
            <Icon name={item.icon} size={22} />
            <span className="kc-side-label">{item.label}</span>
          </Link>
        ))}
      </nav>
      <nav aria-label="More" className="kc-side-more">
        <h2 className="kc-side-heading">More</h2>
        {MORE_LINKS.filter((l) => l.inSidebar).map((l) => (
          <Link key={l.href} href={l.href} className="kc-side-link kc-side-link-sub" title={l.sidebarLabel} {...current(isUnder(p, l.href))}>
            <Icon name={l.icon} size={20} />
            <span className="kc-side-label">{l.sidebarLabel}</span>
          </Link>
        ))}
        {SOON_FEATURES.filter((f) => f.inSidebar).map((f) => {
          const href = `/soon/${f.slug}`;
          return (
            <Link key={f.slug} href={href} className="kc-side-link kc-side-link-soon" {...current(p === href)}>
              {f.title}
              <span className="kc-soon-tag">Soon</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function TabBar({ pathname, admin }: { pathname: string | null; admin: boolean }) {
  const p = pathname ?? "";
  const tab = activeTab(p);
  return (
    <nav aria-label={admin ? "Admin" : "Main"} className="kc-tabbar kc-app-tabs">
      {(admin ? ADMIN_NAV : PRIMARY_NAV).map((item) => (
        <Link key={item.href} href={item.href} className="kc-tab" {...current(admin ? isUnder(p, item.href) : tab === item.href)}>
          <Icon name={item.icon} size={24} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function topTitle(pathname: string | null, admin: boolean): string {
  if (pathname === null) return "";
  return admin ? (ADMIN_NAV.find((i) => isUnder(pathname, i.href))?.label ?? "Admin") : pageTitle(pathname);
}

export function AppShell({ children, variant = "student" }: { children: ReactNode; variant?: "student" | "admin" }) {
  const { session, pendingRequests } = useSession();
  const online = useOnline();
  const [collapsed, toggleCollapsed] = useCollapsed();

  if (session.status === "visitor") return <VisitorShell>{children}</VisitorShell>;

  const me = session.me;
  const admin = variant === "admin";
  const appClass = ["kc-app", admin && "kc-app-admin", collapsed && "is-collapsed"].filter(Boolean).join(" ");

  return (
    <div className={appClass}>
      <a href="#main" className="kc-skip">
        Skip to content
      </a>

      <div className="kc-side-wrap">
        <aside className="kc-sidebar kc-app-side">
          <Link href={admin ? "/admin/users" : "/home"} className="kc-wordmark kc-side-mark">
            KU<span>Connect</span>
          </Link>
          <WithPath>{(p) => <SideNav pathname={p} admin={admin} />}</WithPath>
          {admin ? (
            <div className="kc-side-foot">
              <p className="kc-meta">Signed in as Admin</p>
              <button type="button" className="kc-btn kc-btn-sm" onClick={logOut}>
                Log out
              </button>
            </div>
          ) : (
            <p className="kc-side-foot kc-meta">Not an official University of Karachi service.</p>
          )}
        </aside>
        {/* On the sidebar's edge line, outside the scrolling aside so it is never clipped (D-217). */}
        <button
          type="button"
          className="kc-side-toggle"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Icon name={collapsed ? "chevron" : "back"} size={16} strokeWidth={2.25} />
        </button>
      </div>

      <div className="kc-app-body">
        <header className="kc-topbar kc-app-top">
          <Link href={admin ? "/admin/users" : "/home"} className="kc-wordmark kc-top-mark">
            KU<span>Connect</span>
          </Link>
          <WithPath>{(p) => <p className="kc-top-title">{topTitle(p, admin)}</p>}</WithPath>
          <div className="kc-top-actions">
            {!admin && <MessagesButton count={pendingRequests} />}
            {me && !admin && (
              <Link href="/profile" className="kc-avatar">
                {/* Visible initials + hidden words, so the accessible name contains what is seen (WCAG 2.5.3). */}
                {initials(me.name)}
                <span className="kc-sr-only">, profile of {me.name}</span>
              </Link>
            )}
            {admin && (
              <button type="button" className="kc-btn kc-btn-sm kc-top-logout" onClick={logOut}>
                Log out
              </button>
            )}
          </div>
        </header>
        <main id="main" className="kc-app-main" tabIndex={-1}>
          {!online && <OfflineState />}
          {/* Kept mounted while offline, so anything being typed survives (S23 offline copy). */}
          <div hidden={!online} className="kc-app-content">
            {children}
          </div>
        </main>
      </div>

      <WithPath>{(p) => <TabBar pathname={p} admin={admin} />}</WithPath>
    </div>
  );
}
