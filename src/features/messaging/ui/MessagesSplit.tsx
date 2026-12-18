"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Inbox } from "./Inbox";
import { MessagesProvider } from "./MessagesContext";

// S11/S12 layout: desktop shows the list and the open chat side by side in one card; phone shows the
// list, or the chat full-height once one is open. usePathname is read inside Suspense (Cache Components).

const CHAT_PATH = /^\/messages\/[0-9a-f-]{36}/;

function Split({ children }: { children: ReactNode }) {
  const open = CHAT_PATH.test(usePathname() ?? "");
  return (
    <div className={open ? "kc-msgs kc-msgs-open" : "kc-msgs"}>
      <div className="kc-msgs-list">
        <Inbox />
      </div>
      <div className="kc-msgs-pane">{children}</div>
    </div>
  );
}

export function MessagesSplit({ children }: { children: ReactNode }) {
  return (
    <MessagesProvider>
      <Suspense fallback={<div className="kc-msgs" aria-busy="true" />}>
        <Split>{children}</Split>
      </Suspense>
    </MessagesProvider>
  );
}

/** Right pane on desktop when no chat is open. Hidden on phone (the list is the page there). */
export function PickAChat() {
  return (
    <div className="kc-msgs-pick">
      <p>Pick a chat or a request to read it here.</p>
    </div>
  );
}
