"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { ChatResponse, ChatView, MessageView } from "../types";
import { clockTime, dayLabel, firstName, sameKarachiDay, subLine } from "./format";
import { useMessagesSync } from "./MessagesContext";
import { supabaseSubscribe, type Subscribe } from "./realtime";
import { addOptimistic, confirmSent, markFailed, mergeServer, receive, retrying, type ThreadMessage } from "./thread";

// S12 Chat (FR-011…FR-017; AC10, AC12, AC13, AC14). States from the approved screens: live chat,
// message failed, block confirm, blocked, my request pending, plus the incoming request (S11 Requests).
// Copy: Q-27 name version ("Waiting for Rabia to accept"), Q-04 spec wording ("Not sent, tap to retry"),
// Q-02 own bubbles solid green (approved screens). Pronouns are neutral (we don't store gender).

const MAX = 1000;
const PENDING_POLL_MS = 15_000;
const LIVE_RESYNC_MS = 20_000;

type Load = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ready"; conv: ChatView; nextBefore: string | null };

function newClientId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `c-${Date.now()}-${Math.random()}`;
}

function ChatHeader({ conv, onBlock, onUnblock }: { conv: ChatView; onBlock: () => void; onUnblock: () => void }) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const backHref = conv.status === "REQUESTED" && !conv.iAmRequester ? "/messages/requests" : "/messages";
  const removed = conv.other.id === null;

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | globalThis.KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  return (
    <header className="kc-chat-head">
      <Link href={backHref} className="kc-chat-back" aria-label="Back to messages">
        <Icon name="back" size={22} />
      </Link>
      <span className="kc-initials kc-chat-initials" aria-hidden="true">
        {initials(conv.other.name)}
      </span>
      <div className="kc-chat-who">
        <h2 className="kc-chat-name">{conv.other.name}</h2>
        {subLine(conv.other) && <p className="kc-id-sub">{subLine(conv.other)}</p>}
      </div>
      {!removed && (
        <div className="kc-menu" ref={menuRef}>
          <button
            type="button"
            className="kc-icon-btn"
            aria-label={`More options for ${conv.other.name}`}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            <Icon name="dots" size={22} />
          </button>
          {menu && (
            <div className="kc-menu-pop" role="menu">
              {conv.blockedByMe ? (
                <button
                  type="button"
                  role="menuitem"
                  className="kc-menu-item"
                  onClick={() => {
                    setMenu(false);
                    onUnblock();
                  }}
                >
                  Unblock {firstName(conv.other.name)}
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className="kc-menu-item kc-menu-danger"
                  onClick={() => {
                    setMenu(false);
                    onBlock();
                  }}
                >
                  Block {firstName(conv.other.name)}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

function Thread({ conv, messages, meId, onRetry, older, loadingOlder }: { conv: ChatView; messages: ThreadMessage[]; meId: string; onRetry: (m: ThreadMessage) => void; older: (() => void) | null; loadingOlder: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = messages.at(-1)?.id;
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last]);

  const system =
    conv.status === "ACCEPTED" && conv.acceptedAt
      ? `Request accepted · ${dayLabel(conv.acceptedAt)}`
      : conv.status === "REQUESTED" && conv.iAmRequester && messages[0]
        ? `Request sent · ${clockTime(messages[0].sentAt)}`
        : null;

  return (
    <div className="kc-chat-scroll" ref={ref}>
      <div className="kc-thread" role="log" aria-label={`Messages with ${conv.other.name}`}>
        {older && (
          <button type="button" className="kc-btn kc-btn-sm kc-chat-older" onClick={older} disabled={loadingOlder}>
            {loadingOlder ? "Loading…" : "Show earlier messages"}
          </button>
        )}
        {system && <p className="kc-chat-system">{system}</p>}
        {messages.map((m, i) => {
          const own = m.senderId === meId;
          const newDay = i > 0 && !sameKarachiDay(messages[i - 1].sentAt, m.sentAt);
          return (
            <Fragment key={m.id}>
              {newDay && <p className="kc-chat-system">{dayLabel(m.sentAt)}</p>}
              <div className={["kc-bubble", own && "kc-bubble-own", m.state === "failed" && "kc-bubble-failed", m.state === "sending" && "kc-bubble-sending"].filter(Boolean).join(" ")}>
                <span className="kc-sr-only">{own ? "You" : conv.other.name}, {clockTime(m.sentAt)}: </span>
                {m.body}
              </div>
              {m.state === "failed" && (
                <button type="button" className="kc-bubble-retry" onClick={() => onRetry(m)}>
                  <Icon name="alert" size={16} />
                  Not sent, tap to retry
                </button>
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Composer({ onSend }: { onSend: (body: string) => void }) {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!trimmed || trimmed.length > MAX) return;
    onSend(trimmed);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };
  return (
    <form className="kc-composer" onSubmit={submit}>
      <label htmlFor="kc-composer-input" className="kc-sr-only">
        Message
      </label>
      <textarea
        id="kc-composer-input"
        className="kc-input kc-composer-input"
        rows={1}
        maxLength={MAX}
        value={text}
        placeholder="Write a message"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        aria-describedby={text.length > MAX - 100 ? "kc-composer-count" : undefined}
      />
      {text.length > MAX - 100 && (
        <span id="kc-composer-count" className="kc-meta kc-composer-count">
          {MAX - text.length} characters left
        </span>
      )}
      <button type="submit" className="kc-btn kc-btn-primary kc-composer-send" aria-label="Send message" disabled={!trimmed}>
        <Icon name="up" size={22} />
      </button>
    </form>
  );
}

export function Chat({ conversationId, subscribe = supabaseSubscribe }: { conversationId: string; subscribe?: Subscribe }) {
  const router = useRouter();
  const { session } = useSession();
  const meId = session.me?.id ?? "";
  const { changed } = useMessagesSync();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [busy, setBusy] = useState<null | "accept" | "decline" | "block" | "unblock">(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const fetchLatest = useCallback(async () => {
    const r = await api<ChatResponse>(`/api/conversations/${conversationId}`);
    if (!r.ok) {
      setLoad((l) => (l.status === "ready" ? l : { status: r.status === 404 ? "missing" : "error" }));
      return;
    }
    setLoad((l) => ({ status: "ready", conv: r.data.conversation, nextBefore: l.status === "ready" ? l.nextBefore : r.data.nextBefore }));
    setMessages((list) => mergeServer(list, r.data.messages));
  }, [conversationId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void fetchLatest();
  }, [fetchLatest]);

  const conv = load.status === "ready" ? load.conv : null;
  const live = conv?.status === "ACCEPTED";
  const waiting = conv?.status === "REQUESTED" && conv.iAmRequester;

  // Live delivery once the chat is accepted (RLS only streams accepted chats).
  useEffect(() => {
    if (!live || !meId) return;
    return subscribe(conversationId, {
      onInsert: (m: MessageView) => {
        setMessages((list) => receive(list, m, meId));
        if (m.senderId !== meId) changed(); // my own echo: the send already refreshed the list
      },
      onReady: () => void fetchLatest(),
    });
  }, [live, meId, conversationId, subscribe, fetchLatest, changed]);

  // While my request waits, check now and then whether it was accepted. In a live chat, a slower re-read
  // is the safety net if the Realtime connection drops (new messages are merged, never duplicated).
  useEffect(() => {
    if (!waiting && !live) return;
    const t = setInterval(() => void fetchLatest(), waiting ? PENDING_POLL_MS : LIVE_RESYNC_MS);
    return () => clearInterval(t);
  }, [waiting, live, fetchLatest]);

  const sendBody = useCallback(
    async (body: string, clientId: string) => {
      const r = await api<MessageView>(`/api/conversations/${conversationId}/messages`, { method: "POST", json: { body, clientId } });
      if (r.ok) {
        setMessages((list) => confirmSent(list, clientId, r.data));
        changed();
        return;
      }
      setMessages((list) => markFailed(list, clientId));
      if (r.status !== 0 && r.status >= 400 && r.status < 500) {
        setNotice(r.error.message);
        void fetchLatest(); // the chat may have changed (blocked, closed)
      }
    },
    [conversationId, changed, fetchLatest],
  );

  const send = (body: string) => {
    const clientId = newClientId();
    setNotice(null);
    setMessages((list) => addOptimistic(list, { clientId, senderId: meId, body, conversationId, now: new Date() }));
    void sendBody(body, clientId);
  };

  const retry = (m: ThreadMessage) => {
    setMessages((list) => retrying(list, m.id));
    void sendBody(m.body, m.id);
  };

  const answer = async (kind: "accept" | "decline") => {
    setBusy(kind);
    const r = await api(`/api/conversations/${conversationId}/${kind}`, { method: "POST" });
    setBusy(null);
    if (!r.ok) {
      setNotice(r.error.message);
      return;
    }
    changed();
    if (kind === "decline") router.push("/messages/requests");
    else await fetchLatest();
  };

  const block = async () => {
    if (!conv?.other.id) return;
    setBusy("block");
    const r = await api("/api/blocks", { method: "POST", json: { userId: conv.other.id } });
    setBusy(null);
    setConfirmBlock(false);
    if (!r.ok) {
      setNotice(r.error.message);
      return;
    }
    changed();
    await fetchLatest();
  };

  const unblock = async () => {
    if (!conv?.other.id) return;
    setBusy("unblock");
    const r = await api(`/api/blocks/${conv.other.id}`, { method: "DELETE" });
    setBusy(null);
    if (!r.ok) {
      setNotice(r.error.message);
      return;
    }
    changed();
    await fetchLatest();
  };

  const older = async () => {
    if (load.status !== "ready" || !load.nextBefore) return;
    setLoadingOlder(true);
    const r = await api<ChatResponse>(`/api/conversations/${conversationId}?before=${encodeURIComponent(load.nextBefore)}`);
    setLoadingOlder(false);
    if (!r.ok) return;
    setMessages((list) => mergeServer(list, r.data.messages));
    setLoad((l) => (l.status === "ready" ? { ...l, nextBefore: r.data.nextBefore } : l));
  };

  if (load.status === "loading") {
    return (
      <section className="kc-chat" aria-busy="true" aria-label="Loading chat">
        <div className="kc-chat-head">
          <span className="kc-initials" />
          <span className="kc-skel" style={{ width: 160 }} />
        </div>
        <div className="kc-thread">
          <span className="kc-skel" style={{ width: "50%", height: 40 }} />
          <span className="kc-skel" style={{ width: "40%", height: 40, alignSelf: "flex-end" }} />
        </div>
      </section>
    );
  }
  if (load.status === "missing") {
    return (
      <section className="kc-chat kc-chat-center">
        <div className="kc-state">
          <span className="kc-state-icon">
            <Icon name="msg" size={26} />
          </span>
          <h2 className="kc-h2">This chat isn&apos;t available</h2>
          <p>It may have been removed, or the link is wrong.</p>
          <Link href="/messages" className="kc-btn">
            Back to messages
          </Link>
        </div>
      </section>
    );
  }
  if (load.status === "error" || !conv) {
    return (
      <section className="kc-chat kc-chat-center">
        <Notice tone="error" title="This chat didn't load.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void fetchLatest()}>
            Try again
          </button>
        </Notice>
      </section>
    );
  }

  const name = conv.other.name;
  const first = firstName(name);
  const incoming = conv.status === "REQUESTED" && !conv.iAmRequester;

  return (
    <section className="kc-chat" aria-label={`Chat with ${name}`}>
      <ChatHeader conv={conv} onBlock={() => setConfirmBlock(true)} onUnblock={() => void unblock()} />

      {incoming ? (
        <div className="kc-chat-request">
          {messages.map((m) => (
            <div key={m.id} className="kc-bubble kc-bubble-request">
              {m.body}
            </div>
          ))}
          <p className="kc-meta kc-chat-request-line">They can&apos;t send more until you accept. If you decline, they aren&apos;t told.</p>
          <div className="kc-chat-request-actions">
            <Button variant="primary" loading={busy === "accept"} loadingLabel="Accepting…" disabled={busy !== null} onClick={() => void answer("accept")}>
              <Icon name="check" size={18} />
              Accept
            </Button>
            <Button loading={busy === "decline"} loadingLabel="Declining…" disabled={busy !== null} onClick={() => void answer("decline")}>
              Decline
            </Button>
            <button type="button" className="kc-btn kc-btn-ghost kc-text-danger kc-push-right" disabled={busy !== null} onClick={() => setConfirmBlock(true)}>
              Block
            </button>
          </div>
          {notice && (
            <Notice tone="error" title={notice}>
              {null}
            </Notice>
          )}
        </div>
      ) : conv.status === "DECLINED" ? (
        <div className="kc-chat-center">
          <p className="kc-meta">You declined this request.</p>
        </div>
      ) : (
        <>
          <Thread conv={conv} messages={messages} meId={meId} onRetry={retry} older={load.nextBefore ? () => void older() : null} loadingOlder={loadingOlder} />
          {notice && (
            <div className="kc-chat-notice">
              <Notice tone="error" title={notice}>
                {null}
              </Notice>
            </div>
          )}
          {conv.blockedByMe ? (
            <div className="kc-chat-foot kc-chat-blocked" role="status">
              <b>You blocked {name}</b>
              <p>Neither of you can message the other.</p>
              <Button loading={busy === "unblock"} loadingLabel="Unblocking…" onClick={() => void unblock()}>
                Unblock
              </Button>
            </div>
          ) : conv.closed ? (
            <div className="kc-chat-foot kc-chat-waiting" role="status">
              <b>This conversation is closed.</b>
            </div>
          ) : waiting ? (
            <div className="kc-chat-foot kc-chat-waiting" role="status">
              <b>Waiting for {first} to accept</b>
              <p>You can send more once they accept your request.</p>
            </div>
          ) : (
            <Composer onSend={send} />
          )}
        </>
      )}

      <Dialog
        open={confirmBlock}
        onClose={() => setConfirmBlock(false)}
        title={`Block ${name}?`}
        actions={
          <>
            <Button onClick={() => setConfirmBlock(false)}>Cancel</Button>
            <Button variant="danger" loading={busy === "block"} loadingLabel="Blocking…" onClick={() => void block()}>
              Block
            </Button>
          </>
        }
      >
        <p>You won&apos;t be able to message each other, and you&apos;ll disappear from each other&apos;s batchmates list and search.</p>
        <p className="kc-meta">Their posts on walls stay visible. They aren&apos;t told you blocked them.</p>
      </Dialog>
    </section>
  );
}
