"use client";

import type { ReactNode } from "react";
import { useSession } from "@/features/shell/session";
import { AppShell } from "./AppShell";
import { NoAccess } from "./NoAccess";

/**
 * Admin shell for the admin; S25 inside the student shell for anyone else (AC24). Not a security check:
 * every admin API route checks the role (requireAdmin).
 * While the session loads (and on the server), the page is rendered but hidden, so Next.js can prerender
 * and validate it for instant navigation (it must not be dropped from the tree).
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const { session } = useSession();
  if (session.status === "signed-in" && session.me.role !== "ADMIN") {
    return (
      <AppShell>
        <NoAccess reason="admin" />
      </AppShell>
    );
  }
  const loading = session.status === "loading";
  return (
    <AppShell variant="admin">
      {loading && <div className="kc-skel" style={{ width: "40%", height: 28 }} aria-hidden="true" />}
      <div hidden={loading}>{children}</div>
    </AppShell>
  );
}