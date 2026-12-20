"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { REPLY_BODY_MAX } from "../schemas";

// Reply box on S08: "Your reply" card at the bottom, and the inline box under a reply ("Reply" button,
// or "Edit" on your own reply). Required, ≤ 1,000 characters (BR-016); the server has the final say.

const count = (n: number) => `${n.toLocaleString("en-US")} / ${REPLY_BODY_MAX.toLocaleString("en-US")}`;

export function ReplyComposer({
  label,
  labelHidden = false,
  submitLabel = "Post reply",
  submitName,
  initial = "",
  autoFocus = false,
  onSubmit,
  onCancel,
}: {
  label: string;
  labelHidden?: boolean;
  submitLabel?: string;
  /** Accessible name when several composers are on the page ("Post reply to Hira Khan"). */
  submitName?: string;
  initial?: string;
  autoFocus?: boolean;
  /** Resolves to an error message to show, or null when it worked. */
  onSubmit: (body: string) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const body = text.trim();
    if (!body) {
      setError("Write a reply.");
      return box.current?.focus();
    }
    if (body.length > REPLY_BODY_MAX) {
      setError("Use 1,000 characters or fewer.");
      return box.current?.focus();
    }
    setBusy(true);
    setError(null);
    const problem = await onSubmit(body);
    setBusy(false);
    if (problem) {
      setError(problem);
      return box.current?.focus();
    }
    setText("");
  };

  return (
    <form className="kc-reply-form" onSubmit={(e) => void submit(e)} noValidate>
      <label htmlFor={id} className={labelHidden ? "kc-sr-only" : undefined}>
        {label}
      </label>
      <textarea
        ref={box}
        id={id}
        className="kc-input"
        rows={labelHidden ? 3 : 4}
        placeholder="Share what you know. Be kind, be specific."
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={REPLY_BODY_MAX + 200}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-help`}
        autoFocus={autoFocus}
      />
      <div className="kc-reply-form-foot">
        <span id={`${id}-help`} className={error ? "kc-error-text" : "kc-help"} role={error ? "alert" : undefined}>
          {error ?? count(text.length)}
        </span>
        <div>
          {onCancel && (
            <button type="button" className="kc-btn kc-btn-ghost kc-btn-sm" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="kc-btn kc-btn-primary" disabled={busy} aria-label={submitName}>
            {busy ? "Posting…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
