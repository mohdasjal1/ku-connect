"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import { homePathFor } from "../login-rules";
import { hardNavigate, type Navigate } from "./navigate";

// S02 "For evaluators · Demo accounts" panel (FR-006, AC3, Q-08). Hidden entirely when the server says
// demo login is off (404) or offers no accounts. States: loading (skeleton), error (+ retry), list.

type DemoItem = { id: string; name: string; department: string | null; batch: string | null; tag: "fresher" | "senior" | "admin" };
type Load = { state: "loading" } | { state: "hidden" } | { state: "error" } | { state: "ready"; items: DemoItem[] };

const ADMIN_LINE = "Manages users, reports and the fresher guide";

export function DemoAccounts({ navigate = hardNavigate }: { navigate?: Navigate }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [signingIn, setSigningIn] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    const r = await api<{ items: DemoItem[] }>("/api/auth/demo-accounts");
    if (r.ok) setLoad(r.data.items.length ? { state: "ready", items: r.data.items } : { state: "hidden" });
    else setLoad(r.status === 404 ? { state: "hidden" } : { state: "error" });
  }, []);

  useEffect(() => {
    // Loading the list on mount is the point of this component; fetchList sets state when the reply arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchList();
  }, [fetchList]);

  async function signIn(item: DemoItem) {
    setFailure(null);
    setSigningIn(item.id);
    const r = await api<{ user: { role: "STUDENT" | "ADMIN" } }>("/api/auth/demo-login", { method: "POST", json: { demoAccountId: item.id } });
    if (r.ok) {
      navigate(homePathFor(r.data.user.role));
      return;
    }
    setSigningIn(null);
    setFailure(r.error.message);
  }

  if (load.state === "hidden") return null;

  return (
    <section aria-labelledby="demo-title" style={{ flex: "1 1 420px", minWidth: 0 }}>
      <span className="kc-tag-stamp">For evaluators</span>
      <h2 id="demo-title" className="kc-h2" style={{ margin: "var(--space-3) 0 var(--space-1)" }}>
        Demo accounts
      </h2>
      <p className="kc-lede" style={{ marginBottom: "var(--space-4)" }}>
        One click signs you in. Each account sits in a different department and batch, so you can see how walls and batches change.
      </p>

      {failure && (
        <div style={{ marginBottom: "var(--space-3)" }}>
          <Notice tone="error" title={failure} />
        </div>
      )}

      {load.state === "loading" && (
        <div role="status" aria-label="Loading demo accounts" className="kc-demo-list">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="kc-demo" aria-hidden="true">
              <span className="kc-skel" style={{ width: 36, height: 36, borderRadius: "var(--radius-pill)" }} />
              <span style={{ flex: 1, display: "grid", gap: "var(--space-2)" }}>
                <span className="kc-skel" style={{ width: "40%" }} />
                <span className="kc-skel" style={{ width: "65%" }} />
              </span>
            </div>
          ))}
        </div>
      )}

      {load.state === "error" && (
        <Notice tone="error" title="Demo accounts didn't load.">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setLoad({ state: "loading" });
              void fetchList();
            }}
          >
            Try again
          </Button>
        </Notice>
      )}

      {load.state === "ready" && (
        <ul className="kc-demo-list">
          {load.items.map((item) => {
            const admin = item.tag === "admin";
            const sub = admin ? ADMIN_LINE : [item.department, item.batch, item.tag].filter(Boolean).join(" · ");
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={admin ? "kc-demo kc-demo-admin" : "kc-demo"}
                  onClick={() => signIn(item)}
                  disabled={signingIn !== null}
                  aria-busy={signingIn === item.id || undefined}
                >
                  <span className="kc-initials" aria-hidden="true">
                    {initials(item.name)}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="kc-id-name" style={{ display: "block" }}>
                      {/* The name comes from the visible text (WCAG 2.5.3), so no aria-label that could differ from it. */}
                      <span className="kc-sr-only">Sign in as</span>{" "}
                      {item.name}
                    </span>
                    <span className="kc-id-sub" style={{ display: "block" }}>
                      {sub}
                    </span>
                  </span>
                  <span className="kc-demo-action" aria-hidden="true">
                    {signingIn === item.id ? "Signing in…" : "Sign in"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Q-29 (pending): the approved screen also says "Accounts reset every night.", but no reset job
          exists in the spec, so that sentence is left out until Q-29 is decided. */}
      <p className="kc-meta" style={{ margin: "var(--space-3) 0 0" }}>
        Demo data is made up.
      </p>
    </section>
  );
}
