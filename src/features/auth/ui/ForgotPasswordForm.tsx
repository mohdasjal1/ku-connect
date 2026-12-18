"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import { fieldErrors, forgotPasswordSchema } from "../schemas";

// S04 Forgot password. States: default · invalid email · link sent (+ rate limit / server error).
// The sent state never says whether the email has an account.

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).email);
      return;
    }
    setError(undefined);
    setBusy(true);
    const r = await api("/api/auth/forgot-password", { method: "POST", json: parsed.data });
    setBusy(false);
    if (r.ok) setSentTo(parsed.data.email);
    else if (r.error.fields?.email) setError(r.error.fields.email);
    else setProblem(r.error.message);
  }

  if (sentTo) {
    return (
      <section className="kc-auth-card" style={{ textAlign: "center" }} aria-labelledby="sent-title">
        <div className="kc-state-icon" style={{ margin: "0 auto var(--space-3)" }}>
          <Icon name="mail" size={28} strokeWidth={2} />
        </div>
        <h1 id="sent-title" className="kc-h1" style={{ fontSize: 24, lineHeight: "30px" }}>
          Check your email
        </h1>
        <p className="kc-lede" role="status">
          If an account uses {sentTo}, a reset link is on its way. It can take a few minutes. Check spam too.
        </p>
        <ButtonLink href="/login" variant="primary" block>
          Back to log in
        </ButtonLink>
        <p className="kc-meta" style={{ margin: "var(--space-4) 0 0" }}>
          Didn&apos;t get it?{" "}
          <Button variant="ghost" size="sm" onClick={() => setSentTo(null)}>
            Try again
          </Button>
        </p>
      </section>
    );
  }

  return (
    <section className="kc-auth-card" aria-labelledby="forgot-title">
      <h1 id="forgot-title" className="kc-h1">
        Reset your password
      </h1>
      <p className="kc-lede">Enter the email you signed up with. We&apos;ll send a link to set a new password.</p>
      {problem && (
        <div style={{ marginBottom: "var(--space-4)" }}>
          <Notice tone="error" title={problem} />
        </div>
      )}
      <form className="kc-form" onSubmit={onSubmit} noValidate>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
          disabled={busy}
        />
        <Button type="submit" variant="primary" block loading={busy} loadingLabel="Sending…">
          Send reset link
        </Button>
      </form>
    </section>
  );
}
