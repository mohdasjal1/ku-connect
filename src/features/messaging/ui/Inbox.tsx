"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { ConversationView, InboxResponse } from "../types";
import { listTime, subLine } from "./format";
import { useMessagesSync } from "./MessagesContext";

// S11 Messages list (FR-012, AC11): Chats | Requests (count) as links, rows with name, time and the
// last message (chats) or department · batch (requests). Loading, empty and error states.

const POLL_MS = 30_000;

function preview(c: ConversationView, meId: string | undefined): string {
  if (!c.lastMessage) return "";
  return c.lastMessage.senderId === meId ? `You: ${c.lastMessage.body}` : c.lastMessage.body;
}

function Row({ c, tab, selected, meId }: { c: ConversationView; tab: "chats" | "requests"; selected: boolean; meId?: string }) {
  const waiting = c.status === "REQUESTED" && c.iAmRequester;
  return (
    <li>
      <Link href={`/messages/${c.id}`} className="kc-inbox-row" {...(selected ? { "aria-current": "page" as const } : {})}>
        <span className="kc-initials" aria-hidden="true">
          {initials(c.other.name)}
        </span>
        <span className="kc-inbox-text">
          <span className="kc-inbox-top">
            <b>{c.other.name}</b>
            <time dateTime={c.updatedAt}>{listTime(c.updatedAt)}</time>
          </span>
          <span className="kc-inbox-sub">
            {tab === "requests" ? subLine(c.other) : waiting ? `Waiting · ${preview(c, meId)}` : preview(c, meId)}
          </span>
        </span>
      </Link>
    </li>
  );
}

function Skeleton() {
  return (
    <ul className="kc-inbox-list" role="status" aria-label="Loading messages">
      {[0, 1, 2].map((i) => (
        <li key={i} className="kc-inbox-row kc-inbox-skel" aria-hidden="true">
          <span className="kc-initials" />
          <span className="kc-inbox-text">
            <span className="kc-skel" style={{ width: "45%" }} />
            <span className="kc-skel" style={{ width: "75%", marginTop: 8 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Empty({ tab }: { tab: "chats" | "requests" }) {
  return tab === "chats" ? (
    <div className="kc-state">
      <span className="kc-state-icon">
        <Icon name="msg" size={26} />
      </span>
      <h3>No chats yet</h3>
      <p>Message a batchmate or someone from another department. Your first message goes as a request.</p>
      <div className="kc-state-actions">
        <Link href="/batch/members" className="kc-btn kc-btn-primary">
          See my batchmates
        </Link>
        <Link href="/discover" className="kc-btn">
          Discover students
        </Link>
      </div>
    </div>
  ) : (
    <div className="kc-state">
      <span className="kc-state-icon">
        <Icon name="mail" size={26} />
      </span>
      <h3>No requests</h3>
      <p>When someone messages you for the first time, it shows up here for you to accept or decline.</p>
    </div>
  );
}

export function Inbox() {
  const pathname = usePathname() ?? "/messages";
  // On a chat page the list keeps the tab it was on (open a request → Requests stays selected).
  const fromPath = pathname.startsWith("/messages/requests") ? "requests" : pathname === "/messages" ? "chats" : null;
  const [lastTab, setLastTab] = useState<"chats" | "requests">(fromPath ?? "chats");
  if (fromPath && fromPath !== lastTab) setLastTab(fromPath);
  const tab = fromPath ?? lastTab;
  const selectedId = pathname.match(/^\/messages\/([0-9a-f-]{36})/)?.[1];
  const { session } = useSession();
  const meId = session.me?.id;
  const { version } = useMessagesSync();
  const [state, setState] = useState<{ tab: string; data: InboxResponse | null; failed: boolean }>({ tab, data: null, failed: false });

  const load = useCallback(async () => {
    const r = await api<InboxResponse>(`/api/conversations?tab=${tab}`);
    setState((s) => (r.ok ? { tab, data: r.data, failed: false } : { tab, data: s.tab === tab ? s.data : null, failed: true }));
  }, [tab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on tab/version change
    void load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load, version]);

  const data = state.tab === tab ? state.data : null;
  const count = data?.requestCount ?? 0;

  return (
    <section className="kc-inbox" aria-labelledby="kc-inbox-h">
      <div className="kc-inbox-head">
        <h1 id="kc-inbox-h" className="kc-inbox-title">
          Messages
        </h1>
        <Link href="/discover" className="kc-btn kc-btn-sm">
          <Icon name="search" size={18} />
          Find people
        </Link>
      </div>
      <nav className="kc-inbox-tabs" aria-label="Messages">
        <Link href="/messages" className="kc-inbox-tab" {...(tab === "chats" ? { "aria-current": "page" as const } : {})}>
          Chats
        </Link>
        <Link href="/messages/requests" className="kc-inbox-tab" {...(tab === "requests" ? { "aria-current": "page" as const } : {})}>
          Requests
          {count > 0 && (
            <span className="kc-badge kc-badge-inline">
              {count}
              <span className="kc-sr-only"> new</span>
            </span>
          )}
        </Link>
      </nav>
      {state.failed && !data ? (
        <div className="kc-inbox-pad">
          <Notice tone="error" title="Your messages didn't load.">
            <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
              Try again
            </button>
          </Notice>
        </div>
      ) : !data ? (
        <Skeleton />
      ) : data.items.length === 0 ? (
        <Empty tab={tab} />
      ) : (
        <ul className="kc-inbox-list">
          {data.items.map((c) => (
            <Row key={c.id} c={c} tab={tab} selected={c.id === selectedId} meId={meId} />
          ))}
        </ul>
      )}
    </section>
  );
}
