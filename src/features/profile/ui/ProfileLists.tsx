"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import type { BlockedPerson, SavedHomeResponse } from "../types";

// S17 "Saved home" and "Blocked people" sections. Each loads on its own and has loading, empty,
// error (notice + retry) and success feedback (toast from the page).

type Load<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

function useLoad<T>(path: string) {
  const [state, setState] = useState<Load<T>>({ status: "loading" });
  const load = useCallback(async () => {
    setState({ status: "loading" });
    const r = await api<T>(path);
    setState(r.ok ? { status: "ready", data: r.data } : { status: "error" });
  }, [path]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    void load();
  }, [load]);
  return { state, setState, load };
}

function Skeleton() {
  return (
    <div className="kc-prof-row" aria-hidden="true">
      <div className="kc-prof-row-text">
        <span className="kc-skel kc-prof-skel-short" />
        <span className="kc-skel kc-prof-skel-long" />
      </div>
    </div>
  );
}

function Retry({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <Notice tone="error" title={title}>
      <button type="button" className="kc-link kc-link-button" onClick={onRetry}>
        Try again
      </button>
    </Notice>
  );
}

export function SavedHomeSection({ onToast }: { onToast: (m: string) => void }) {
  const { state, setState, load } = useLoad<SavedHomeResponse>("/api/trip/saved");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    const r = await api("/api/trip/saved", { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return setError("Couldn't remove your saved home. Try again.");
    setState({ status: "ready", data: { home: null, departmentId: null } });
    onToast("Saved home removed");
    document.getElementById("kc-prof-home")?.focus(); // the focused button is gone
  };

  return (
    <section className="kc-card kc-prof-section" aria-labelledby="kc-prof-home">
      <h2 id="kc-prof-home" className="kc-h2" tabIndex={-1}>
        Saved home
      </h2>
      <p className="kc-prof-lead">Only you can see this. It&apos;s never shown to other students.</p>
      {error && <Notice tone="error" title={error} />}
      {state.status === "loading" ? (
        <Skeleton />
      ) : state.status === "error" ? (
        <Retry title="Your saved home didn't load." onRetry={() => void load()} />
      ) : state.data.home ? (
        <div className="kc-prof-row">
          <div className="kc-prof-row-text">
            <span className="kc-prof-label">Home area (private)</span>
            <span className="kc-prof-value">{state.data.home.label || "Saved location"}</span>
          </div>
          <div className="kc-prof-actions">
            <ButtonLink href="/trip" aria-label="Edit saved home">
              Edit
            </ButtonLink>
            <Button variant="ghost" className="kc-btn-text-danger" aria-label="Remove saved home" loading={busy} loadingLabel="Removing…" onClick={() => void remove()}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div className="kc-prof-row">
          <p className="kc-prof-empty">No saved home yet. Save one from the trip planner.</p>
          <div className="kc-prof-actions">
            <ButtonLink href="/trip">Plan a trip</ButtonLink>
          </div>
        </div>
      )}
    </section>
  );
}

export function BlockedSection({ onToast }: { onToast: (m: string) => void }) {
  const { state, setState, load } = useLoad<{ items: BlockedPerson[] }>("/api/blocks");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unblock = async (p: BlockedPerson & { id: string }) => {
    setBusyId(p.id);
    setError(null);
    const r = await api(`/api/blocks/${p.id}`, { method: "DELETE" });
    setBusyId(null);
    if (!r.ok) return setError(`Couldn't unblock ${p.name}. Try again.`);
    setState((s) => (s.status === "ready" ? { status: "ready", data: { items: s.data.items.filter((x) => x.id !== p.id) } } : s));
    onToast(`${p.name} unblocked`);
    document.getElementById("kc-prof-blocked")?.focus(); // the focused button is gone
  };

  return (
    <section className="kc-card kc-prof-section" aria-labelledby="kc-prof-blocked">
      <h2 id="kc-prof-blocked" className="kc-h2" tabIndex={-1}>
        Blocked people
      </h2>
      <p className="kc-prof-lead">They can&apos;t message you or see you in lists. Their wall posts stay visible.</p>
      {error && <Notice tone="error" title={error} />}
      {state.status === "loading" ? (
        <Skeleton />
      ) : state.status === "error" ? (
        <Retry title="Your blocked list didn't load." onRetry={() => void load()} />
      ) : state.data.items.length === 0 ? (
        <p className="kc-prof-empty kc-prof-row">You haven&apos;t blocked anyone.</p>
      ) : (
        <ul className="kc-prof-list">
          {state.data.items.map((p, i) => (
            <li key={p.id ?? `removed-${i}`} className="kc-prof-row">
              <div className="kc-prof-row-text">
                <span className="kc-prof-label">{p.name}</span>
                {(p.department || p.batch) && <span className="kc-prof-value">{[p.department?.shortName, p.batch?.label].filter(Boolean).join(" · ")}</span>}
              </div>
              {p.id && (
                <div className="kc-prof-actions">
                  <Button
                    aria-label={`Unblock ${p.name}`}
                    loading={busyId === p.id}
                    loadingLabel="Unblocking…"
                    onClick={() => void unblock(p as BlockedPerson & { id: string })}
                  >
                    Unblock
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
