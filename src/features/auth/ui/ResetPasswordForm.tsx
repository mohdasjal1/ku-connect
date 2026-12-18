"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import { fieldErrors, resetPasswordSchema } from "../schemas";

// S24 Set new password (Recommendation layout from the screen spec, Q-06a): same card as S04.
// States: form · validation errors · saving · success · expired link.

const EXPIRED = "This link has expired. Request a new one.";

export function ResetPasswordForm({ expired = false }: { expired?: boolean }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [state, setState] = useState<"form" | "saving" | "done" | "expired">(expired ? "expired" : "form");
  const [problem, setProblem] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirm });
    if (!parsed.success) {
      setFields(fieldErrors(parsed.error));
      return;
    }
    setFields({});
    setState("saving");
    const r = await api("/api/auth/reset-password", { method: "POST", json: parsed.data });
    if (r.ok) return setState("done");
    if (r.status === 401) return setState("expired");
    setState("form");
    if (r.error.fields) setFields(r.error.fields);
    else setProblem(r.error.message);
  }

  return (
    <section className="kc-auth-card" aria-labelledby="reset-title">
      <h1 id="reset-title" className="kc-h1">
        Set a new password
      </h1>
      {state === "expired" && (
        <div style={{ marginTop: "var(--space-4)" }}>
          <Notice tone="error" title={EXPIRED}>
            <Link href="/forgot-password" className="kc-link">
              Request a new link
            </Link>
          </Notice>
        </div>
      )}
      {state === "done" && (
        <div style={{ display: "grid", gap: "var(--space-4)", marginTop: "var(--space-4)" }}>
          <Notice tone="ok" title="Password changed. Log in with your new password." />
          <ButtonLink href="/login" variant="primary" block>
            Log in
          </ButtonLink>
        </div>
      )}
      {(state === "form" || state === "saving") && (
        <>
          <p className="kc-lede">Use at least 8 characters.</p>
          {problem && (
            <div style={{ marginBottom: "var(--space-4)" }}>
              <Notice tone="error" title={problem} />
            </div>
          )}
          <form className="kc-form" onSubmit={onSubmit} noValidate>
            <TextField
              label="New password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fields.password}
              disabled={state === "saving"}
            />
            <TextField
              label="Confirm new password"
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={fields.confirm}
              disabled={state === "saving"}
            />
            <Button type="submit" variant="primary" block loading={state === "saving"} loadingLabel="Saving…">
              Save new password
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
