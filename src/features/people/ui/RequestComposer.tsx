"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { initials } from "@/components/ui/Identity";
import { firstName, subLine } from "@/features/messaging/ui/format";
import { api } from "@/lib/api-client";
import type { Person } from "../types";

// S13 "Message request" (FR-011, AC10): one message to someone you have no chat with. The rules are
// the server's (T-08); this only shows the answer. Used by Discover and Batchmates.

const MAX = 1000;

export type ComposerResult =
  | { kind: "sent"; conversationId: string } // 201: request sent (or silently dropped, BR-007)
  | { kind: "chat"; conversationId: string } // 200: they had asked you, so you're connected (BR-005)
  | { kind: "limit" } // 422 DAILY_LIMIT (AC15)
  | { kind: "cooldown" } // 422 COOLDOWN (BR-006)
  | { kind: "changed"; message: string }; // 409: already pending / already a chat

export function RequestComposer({ person, onClose, onResult }: { person: Person | null; onClose: () => void; onResult: (p: Person, r: ComposerResult) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fieldId = useId();
  const helpId = useId();

  const close = () => {
    setText("");
    setError(null);
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!person) return;
    const body = text.trim();
    if (!body) return setError("Write a message.");
    if (body.length > MAX) return setError("Keep it under 1,000 characters.");
    setBusy(true);
    setError(null);
    const r = await api<{ conversation: { id: string } }>("/api/conversations", { method: "POST", json: { toUserId: person.id, body } });
    setBusy(false);
    if (r.ok) {
      setText("");
      onResult(person, { kind: r.status === 200 ? "chat" : "sent", conversationId: r.data.conversation.id });
      return;
    }
    const code = r.error.code;
    if (code === "DAILY_LIMIT" || code === "COOLDOWN") {
      setText("");
      onResult(person, { kind: code === "DAILY_LIMIT" ? "limit" : "cooldown" });
      return;
    }
    if (code === "ALREADY_PENDING" || code === "ALREADY_CHAT") {
      setText("");
      onResult(person, { kind: "changed", message: r.error.message });
      return;
    }
    setError(r.error.fields?.body ?? r.error.message);
  };

  const first = person ? firstName(person.name) : "";
  return (
    <Dialog
      open={person !== null}
      onClose={close}
      title="Message request"
      actions={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" type="submit" form={fieldId + "-form"} loading={busy} loadingLabel="Sending…">
            Send request
          </Button>
        </>
      }
    >
      {person && (
        <form id={fieldId + "-form"} onSubmit={submit} noValidate>
          <div className="kc-id kc-composer-who">
            <span className="kc-initials" aria-hidden="true">
              {initials(person.name)}
            </span>
            <span>
              <b>{person.name}</b>
              <span className="kc-id-sub">{subLine(person)}</span>
            </span>
          </div>
          <div className={error ? "kc-field is-error" : "kc-field"}>
            <label htmlFor={fieldId}>
              Your first message
            </label>
            <textarea
              id={fieldId}
              className="kc-input kc-request-input"
              rows={4}
              maxLength={MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={helpId}
            />
            <p id={helpId} className="kc-help kc-request-help">
              <span>{error ?? `You can send one message. More once ${first} accepts.`}</span>
              <span className="kc-request-count">{text.length.toLocaleString("en-US")} / 1,000</span>
            </p>
          </div>
        </form>
      )}
    </Dialog>
  );
}
