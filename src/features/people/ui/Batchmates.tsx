"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api-client";
import type { BatchMembersResponse, Person } from "../types";
import { BatchHeader } from "./BatchHeader";
import { useRequestFlow } from "./Discover";
import { PeopleSkeleton, PersonRow } from "./PersonRow";

// S07 My batch · Batchmates (FR-010, FR-015, AC14): everyone in your batch A to Z, you included,
// each with the action for your relation. Blocked people (either way) are never listed.

const PAGE = 20;
const DEBOUNCE_MS = 300;

export function Batchmates() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [state, setState] = useState<{ status: "loading" | "error" | "ready"; data: BatchMembersResponse | null }>({ status: "loading", data: null });
  const [more, setMore] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setState((s) => ({ status: "loading", data: s.data }));
    const p = new URLSearchParams({ limit: String(PAGE) });
    if (debounced) p.set("q", debounced);
    const r = await api<BatchMembersResponse>(`/api/batch/members?${p}`);
    if (mine !== seq.current) return;
    setState((s) => (r.ok ? { status: "ready", data: r.data } : { status: "error", data: s.data }));
  }, [debounced]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch when the search changes
    void load();
  }, [load]);

  const setItems = useCallback(
    (fn: (items: Person[]) => Person[]) => setState((s) => (s.data ? { ...s, data: { ...s.data, items: fn(s.data.items) } } : s)),
    [],
  );
  const flow = useRequestFlow(setItems);

  const showMore = async () => {
    if (!state.data?.nextCursor) return;
    setMore(true);
    const p = new URLSearchParams({ limit: String(PAGE), cursor: state.data.nextCursor });
    if (debounced) p.set("q", debounced);
    const r = await api<BatchMembersResponse>(`/api/batch/members?${p}`);
    setMore(false);
    if (r.ok) setState((s) => (s.data ? { status: "ready", data: { ...r.data, items: [...s.data.items, ...r.data.items] } } : s));
  };

  const data = state.data;
  return (
    <div className="kc-page kc-page-batch">
      <BatchHeader batch={data?.batch ?? null} tab="members" />

      <div className="kc-search kc-batch-search">
        <Icon name="search" size={20} />
        <label htmlFor="kc-mates-q" className="kc-sr-only">
          Find a batchmate by name
        </label>
        <input id="kc-mates-q" className="kc-input" type="search" placeholder="Find a batchmate by name" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={80} />
      </div>
      <p className="kc-meta kc-batch-hint">Message anyone. Your first message goes as a request until they accept.</p>
      <div className="kc-people-banners">{flow.banners}</div>

      {state.status === "error" && !data ? (
        <Notice tone="error" title="Your batchmates didn't load.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
            Try again
          </button>
        </Notice>
      ) : !data ? (
        <div className="kc-card kc-mates">
          <PeopleSkeleton rows={6} />
        </div>
      ) : data.items.length === 0 ? (
        <div className="kc-card kc-state" role="status">
          <span className="kc-state-icon">
            <Icon name="batch" size={26} />
          </span>
          <h2 className="kc-h2">{debounced ? `No batchmate called "${debounced}"` : "No batchmates yet"}</h2>
          <p>{debounced ? "Check the spelling, or search everyone on Discover." : "When others from your batch sign up, they'll show up here."}</p>
        </div>
      ) : (
        <section className="kc-card kc-mates" aria-labelledby="kc-mates-head" aria-busy={state.status === "loading"}>
          <h2 id="kc-mates-head" className="kc-mates-head">
            A to Z · {data.total} {data.total === 1 ? "member" : "members"}
          </h2>
          <ul className="kc-mates-list">
            {data.items.map((p) => (
              <PersonRow key={p.id} person={p} onMessage={flow.open} />
            ))}
          </ul>
          {data.nextCursor && (
            <p className="kc-mates-foot">
              Showing {data.items.length} of {data.total} ·{" "}
              <button type="button" className="kc-link kc-link-button" onClick={() => void showMore()} disabled={more}>
                {more ? "Loading…" : "Show more"}
              </button>
            </p>
          )}
        </section>
      )}
      {flow.ui}
    </div>
  );
}
