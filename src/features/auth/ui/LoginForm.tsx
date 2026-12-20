"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import { homePathFor, safeNextPath } from "../login-rules";
import { fieldErrors, loginSchema } from "../schemas";
import { hardNavigate, type Navigate } from "./navigate";

// S02 login card. States: default · wrong password · signing in · banned (+ network/server error).

type Problem = { kind: "credentials" } | { kind: "banned" } | { kind: "other"; message: string } | null;

export function LoginForm({ next, navigate = hardNavigate }: { next?: string | null; navigate?: Navigate }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<Problem>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // /login?banned=1: sent here after being banned while signed in (T-15, AC22). Read in the browser so the page stays static.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
    if (new URLSearchParams(window.location.search).get("banned") === "1") setProblem({ kind: "banned" });
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFields(fieldErrors(parsed.error));
      return;
    }
    setFields({});
    setBusy(true);
    const r = await api<{ user: { role: "STUDENT" | "ADMIN" } }>("/api/auth/login", { method: "POST", json: parsed.data });
    if (r.ok) {
      // ?next= is read here, at submit time, so the page itself stays static (no Suspense swap that
      // would drop what the user is typing). The `next` prop overrides it (tests).
      const wanted = next !== undefined ? next : new URLSearchParams(window.location.search).get("next");
      navigate(safeNextPath(wanted) ?? homePathFor(r.data.user.role));
      return; // keep the busy state while the page changes
    }
    setBusy(false);
    if (r.error.code === "INVALID_CREDENTIALS") setProblem({ kind: "credentials" });
    else if (r.error.code === "BANNED") setProblem({ kind: "banned" });
    else if (r.error.code === "VALIDATION" && r.error.fields) setFields(r.error.fields);
    else setProblem({ kind: "other", message: r.error.message });
  }

  return (
    <section className="kc-auth-card" aria-labelledby="login-title">
      <h1 id="login-title" className="kc-h1">
        Welcome back
      </h1>
      <p className="kc-lede">Log in to see what your batch is talking about.</p>

      {problem && (
        <div style={{ marginBottom: "var(--space-4)" }}>
          {problem.kind === "credentials" && (
            <Notice tone="error" title="That email and password don't match.">
              Check for typos, or reset your password.
            </Notice>
          )}
          {problem.kind === "banned" && (
            <Notice tone="error" icon="ban" title="This account has been suspended.">
              It was banned for breaking the community rules. Contact the KU Connect team if you think this is a mistake.
            </Notice>
          )}
          {problem.kind === "other" && <Notice tone="error" title={problem.message} />}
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
          error={fields.email}
          disabled={busy}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password}
          disabled={busy}
          labelAction={
            <Link href="/forgot-password" className="kc-link">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" variant="primary" block loading={busy} loadingLabel="Logging in…">
          Log in
        </Button>
      </form>
      <p className="kc-meta" style={{ margin: "var(--space-5) 0 0", textAlign: "center" }}>
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="kc-link">
          Sign up with your fee voucher
        </Link>
      </p>
    </section>
  );
}
