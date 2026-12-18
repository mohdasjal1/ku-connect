"use client";

import type { ReactNode } from "react";
import { useSession } from "@/features/shell/session";
import { AppShell } from "./AppShell";
import { NoAccess } from "./NoAccess";

/** Admin shell for the admin; S25 inside the student shell for anyone else (AC24). Not a security check. */
export function AdminGate({ children }: { children: ReactNode }) {
  const { session } = useSession();
  if (session.status === "signed-in" && session.me.role !== "ADMIN") {
    return (
      <AppShell>
        <NoAccess reason="admin" />
      </AppShell>
    );
  }
  return (
    <AppShell variant="admin">
      {session.status === "loading" ? <div className="kc-skel" style={{ width: "40%", height: 28 }} aria-hidden="true" /> : children}
    </AppShell>
  );
}
