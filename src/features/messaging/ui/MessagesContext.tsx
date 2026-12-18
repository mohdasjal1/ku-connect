"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/features/shell/session";

// Lets the chat pane tell the inbox list (and the header badge) to re-read after a send, accept,
// decline or block, so both panes agree on desktop without a page reload. Calls within COALESCE_MS
// become one re-read (a send and its Realtime echo, several messages arriving together).

const COALESCE_MS = 600;

const Ctx = createContext<{ version: number; changed: () => void }>({ version: 0, changed: () => {} });

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const { refreshPending } = useSession();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const changed = useCallback(() => {
    if (timer.current) return;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setVersion((v) => v + 1);
      refreshPending();
    }, COALESCE_MS);
  }, [refreshPending]);
  const value = useMemo(() => ({ version, changed }), [version, changed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMessagesSync = () => useContext(Ctx);
