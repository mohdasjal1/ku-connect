"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { hardNavigate } from "@/features/auth/ui/navigate";
import { api } from "@/lib/api-client";

// Who is signed in, and the Messages badge count (FR-038), for the app shell.
// Read in the browser from the API (Hybrid C), so pages stay static and the shell never blocks on it.
// The proxy already sent visitors away from protected pages; this only decides what the shell shows.

export type Me = {
  id: string;
  name: string;
  role: "STUDENT" | "ADMIN";
  department: { id: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
};

export type SessionState =
  | { status: "loading"; me: null }
  | { status: "signed-in"; me: Me }
  | { status: "visitor"; me: null };

type Ctx = {
  session: SessionState;
  pendingRequests: number;
  /** Re-read the badge now (after accepting or declining a request). */
  refreshPending: () => void;
  /** Show a changed name or program in the shell at once (S17). */
  updateMe: (me: Me) => void;
};

const SessionContext = createContext<Ctx | null>(null);

const POLL_MS = 30_000;

export function SessionProvider({ children, initial }: { children: ReactNode; initial?: SessionState }) {
  const [session, setSession] = useState<SessionState>(initial ?? { status: "loading", me: null });
  const [pendingRequests, setPending] = useState(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (initial) return;
    void api<Me>("/api/me").then((r) => {
      if (!alive.current) return;
      // Banned while signed in (AC22): /api/me has cleared the session; show the S02 banned message.
      if (!r.ok && r.error.code === "BANNED") return hardNavigate("/login?banned=1");
      setSession(r.ok ? { status: "signed-in", me: r.data } : { status: "visitor", me: null });
    });
    return () => {
      alive.current = false;
    };
  }, [initial]);

  const isStudent = session.status === "signed-in" && session.me.role === "STUDENT";

  const refreshPending = useCallback(() => {
    void api<{ pendingRequests: number }>("/api/conversations/unread-count").then((r) => {
      if (alive.current && r.ok) setPending(r.data.pendingRequests);
    });
  }, []);

  useEffect(() => {
    if (!isStudent) return;
    refreshPending();
    const timer = setInterval(refreshPending, POLL_MS);
    window.addEventListener("focus", refreshPending);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshPending);
    };
  }, [isStudent, refreshPending]);

  const updateMe = useCallback((me: Me) => {
    const { id, name, role, department, batch } = me;
    setSession({ status: "signed-in", me: { id, name, role, department, batch } });
  }, []);

  const value = useMemo(() => ({ session, pendingRequests, refreshPending, updateMe }), [session, pendingRequests, refreshPending, updateMe]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Ctx {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
