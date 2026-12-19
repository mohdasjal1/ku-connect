import type { IconName } from "@/components/ui/Icon";

// Navigation (design/NAVIGATION_MAP.md, approved F12 + screens). One source for the sidebar, tab bar,
// More page (S18), coming-soon pages (S19) and the top-bar page titles.

export type NavItem = { href: string; label: string; icon: IconName };

/** Five primary destinations: bottom tabs below 960 px, sidebar from 960 px. */
export const PRIMARY_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/batch", label: "My batch", icon: "batch" },
  { href: "/walls", label: "Walls", icon: "walls" },
  { href: "/trip", label: "Trip", icon: "trip" },
  { href: "/more", label: "More", icon: "more" },
];

/** Built links on S18 (and the first two in the desktop sidebar "More" group). */
export const MORE_LINKS: (NavItem & { line: string; inSidebar: boolean; sidebarLabel: string })[] = [
  { href: "/guide", label: "First things first", sidebarLabel: "First things first", icon: "book", line: "Guides written by seniors", inSidebar: true },
  { href: "/profile", label: "Profile and settings", sidebarLabel: "Profile", icon: "user", line: "Name, program, saved home, blocked people", inSidebar: true },
  { href: "/discover", label: "Discover students", sidebarLabel: "Discover students", icon: "search", line: "Find people across KU", inSidebar: false },
];

export type SoonFeature = {
  slug: string;
  title: string;
  /** Card line on S18. */
  line: string;
  /** Sentence on S19 before "We're building this after the first release." */
  description: string;
  icon: IconName;
  /** The approved desktop sidebar lists the first four only. */
  inSidebar: boolean;
};

/** The six modules that are not built in Phase 1 (AC25). Copy from the approved S18/S19 screens. */
export const SOON_FEATURES: SoonFeature[] = [
  { slug: "events", title: "Events", line: "Society meetups, seminars and sports days in one calendar.", description: "Society meetups, seminars and sports days in one calendar.", icon: "calendar", inSidebar: true },
  { slug: "marketplace", title: "Marketplace", line: "Buy and sell used books, lab coats and calculators.", description: "Buy and sell used books, lab coats and calculators with other KU students.", icon: "bag", inSidebar: true },
  { slug: "lost-and-found", title: "Lost and found", line: "Post what you lost, or what you found on campus.", description: "Post what you lost, or what you found on campus.", icon: "search", inSidebar: true },
  { slug: "student-deals", title: "Student deals", line: "Discounts for KU students at nearby shops.", description: "Discounts for KU students at nearby shops.", icon: "tag", inSidebar: true },
  { slug: "gpa-calculator", title: "GPA calculator", line: "Work out your semester GPA and CGPA.", description: "Work out your semester GPA and CGPA.", icon: "calc", inSidebar: false },
  { slug: "mentorship", title: "Mentorship", line: "Get matched with a senior from your department.", description: "Get matched with a senior from your department.", icon: "user", inSidebar: false },
];

export function soonFeature(slug: string): SoonFeature | undefined {
  return SOON_FEATURES.find((f) => f.slug === slug);
}

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

/** The primary tab a page belongs to (for aria-current). Pages reached from More count as More. */
export function activeTab(pathname: string): string | null {
  for (const item of PRIMARY_NAV) if (isUnder(pathname, item.href)) return item.href;
  if (["/posts"].some((p) => isUnder(pathname, p))) return "/walls";
  if (["/soon", "/guide", "/profile", "/discover"].some((p) => isUnder(pathname, p))) return "/more";
  return null;
}

/** Top-bar breadcrumb on desktop ("More / Marketplace", "Messages"). */
export function pageTitle(pathname: string): string {
  const soon = pathname.match(/^\/soon\/([^/]+)/);
  if (soon) {
    const f = soonFeature(soon[1]);
    return f ? `More / ${f.title}` : "More";
  }
  if (isUnder(pathname, "/messages")) return "Messages";
  if (pathname === "/posts/new") return "Walls / New post";
  if (/^\/posts\/[^/]+\/edit$/.test(pathname)) return "Walls / Edit post";
  if (isUnder(pathname, "/posts")) return "Walls";
  const more = MORE_LINKS.find((l) => isUnder(pathname, l.href));
  if (more) return more.sidebarLabel;
  const primary = PRIMARY_NAV.find((i) => isUnder(pathname, i.href));
  return primary?.label ?? "";
}
