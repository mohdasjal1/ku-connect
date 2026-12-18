"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { subLine } from "@/features/messaging/ui/format";
import type { Person } from "../types";

// Identity with action (S07, S13). The action follows `relation` (API_CONTRACTS §3):
// none → "Message" (composer) · request_sent → "Request sent" (disabled) · request_received → "Reply"
// (their request) · chat → "Open chat" · self → "You" · cooldown → disabled with the reason (Q-06g).

export const COOLDOWN_LINE = "You can't message this person right now";

export function PersonAction({ person, onMessage }: { person: Person; onMessage: (p: Person) => void }) {
  const chatHref = person.conversationId ? `/messages/${person.conversationId}` : "/messages";
  switch (person.relation) {
    case "self":
      return <span className="kc-person-you">You</span>;
    case "request_sent":
      return (
        <span className="kc-person-pending" aria-label={`Request sent to ${person.name}`}>
          Request sent
        </span>
      );
    case "chat":
      return (
        <Link href={chatHref} className="kc-btn kc-btn-sm" aria-label={`Open chat with ${person.name}`}>
          <Icon name="msg" size={18} />
          Open chat
        </Link>
      );
    case "request_received":
      return (
        <Link href={chatHref} className="kc-btn kc-btn-sm" aria-label={`Reply to ${person.name}'s request`}>
          <Icon name="msg" size={18} />
          Reply
        </Link>
      );
    case "cooldown":
      return (
        <span className="kc-person-cooldown">
          <button type="button" className="kc-btn kc-btn-sm" disabled aria-describedby={`cool-${person.id}`}>
            <Icon name="msg" size={18} />
            Message
          </button>
          <span id={`cool-${person.id}`} className="kc-meta">
            {COOLDOWN_LINE}
          </span>
        </span>
      );
    default:
      return (
        <button type="button" className="kc-btn kc-btn-sm" onClick={() => onMessage(person)} aria-label={`Message ${person.name}`}>
          <Icon name="msg" size={18} />
          Message
        </button>
      );
  }
}

export function PersonRow({ person, onMessage, as: Tag = "li", className = "kc-person" }: { person: Person; onMessage: (p: Person) => void; as?: "li" | "div"; className?: string }) {
  return (
    <Tag className={className}>
      <span className="kc-initials" aria-hidden="true">
        {initials(person.name)}
      </span>
      <span className="kc-person-text">
        <b>{person.name}</b>
        <span className="kc-id-sub">{subLine(person)}</span>
      </span>
      <PersonAction person={person} onMessage={onMessage} />
    </Tag>
  );
}

export function PeopleSkeleton({ rows = 4, className = "kc-person" }: { rows?: number; className?: string }) {
  return (
    <ul className="kc-people-skel" role="status" aria-label="Loading students">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className={className} aria-hidden="true">
          <span className="kc-initials kc-skel-circle" />
          <span className="kc-person-text">
            <span className="kc-skel" style={{ width: "50%" }} />
            <span className="kc-skel" style={{ width: "35%", marginTop: 6 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Apply a composer result to the row it came from. */
export function afterRequest(p: Person, kind: "sent" | "chat" | "cooldown", conversationId: string | null): Person {
  return { ...p, relation: kind === "sent" ? "request_sent" : kind, conversationId: conversationId ?? p.conversationId };
}
