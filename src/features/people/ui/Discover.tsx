"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { firstName } from "@/features/messaging/ui/format";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { PeopleResponse, Person } from "../types";
import { PeopleSkeleton, PersonRow, afterRequest } from "./PersonRow";
import { RequestComposer, type ComposerResult } from "./RequestComposer";

// S13 Discover (FR-018, AC14, AC15): search by name, department and batch year; send a request.
// States: before searching, loading, results, no results, error, request sent (toast), daily limit.

type Department = { id: string; name: string; shortName: string };
type Structure = { faculties: { departments: Department[] }[]; intakeYears: number[] };

const DEBOUNCE_MS = 300;
const PAGE = 20;

export const LIMIT_TITLE = "Daily request limit reached"; // spec copy (Q-28)
export const LIMIT_LINE = "You can send more tomorrow. Chats you already have still work.";

export function useRequestFlow(setItems: (fn: (items: Person[]) => Person[]) => void) {
  const [composing, setComposing] = useState<Person | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { refreshPending } = useSession();
  const clearToast = useCallback(() => setToast(null), []);

  const onResult = useCallback(
    (p: Person, r: ComposerResult) => {
      setComposing(null);
      const update = (fn: (x: Person) => Person) => setItems((items) => items.map((x) => (x.id === p.id ? fn(x) : x)));
      if (r.kind === "sent") {
        update((x) => afterRequest(x, "sent", r.conversationId));
        setToast(`Request sent to ${firstName(p.name)}`);
      } else if (r.kind === "chat") {
        update((x) => afterRequest(x, "chat", r.conversationId));
        setToast(`You and ${firstName(p.name)} can chat now`);
        refreshPending();
      } else if (r.kind === "cooldown") {
        update((x) => afterRequest(x, "cooldown", null));
      } else if (r.kind === "limit") {
        setLimitHit(true);
      } else {
        setNotice(r.message);
      }
    },
    [setItems, refreshPending],
  );

  const ui = (
    <>
      <RequestComposer person={composing} onClose={() => setComposing(null)} onResult={onResult} />
      <Toast message={toast} onDone={clearToast} />
    </>
  );
  const banners = (
    <>
      {limitHit && (
        <Notice tone="error" title={LIMIT_TITLE}>
          {LIMIT_LINE}
        </Notice>
      )}
      {notice && <Notice title={notice} />}
    </>
  );
  return { open: setComposing, ui, banners };
}

export function Discover() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [year, setYear] = useState("");
  const [structure, setStructure] = useState<Structure | null>(null);
  const [state, setState] = useState<{ status: "idle" | "loading" | "error" | "ready"; data: PeopleResponse | null }>({ status: "idle", data: null });
  const [more, setMore] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    void api<Structure>("/api/structure").then((r) => r.ok && setStructure(r.data));
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const departments = useMemo(
    () => (structure?.faculties.flatMap((f) => f.departments) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
    [structure],
  );
  const searching = Boolean(debounced || departmentId || year);
  const params = useMemo(() => {
    const p = new URLSearchParams({ limit: String(PAGE) });
    if (debounced) p.set("q", debounced);
    if (departmentId) p.set("departmentId", departmentId);
    if (year) p.set("year", year);
    return p;
  }, [debounced, departmentId, year]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setState((s) => ({ status: "loading", data: s.data }));
    const r = await api<PeopleResponse>(`/api/people?${params}`);
    if (mine !== seq.current) return; // a newer search started
    setState(r.ok ? { status: "ready", data: r.data } : { status: "error", data: null });
  }, [params]);

  useEffect(() => {
    if (!searching) {
      seq.current++;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when filters are cleared
      setState({ status: "idle", data: null });
      return;
    }
    void load();
  }, [searching, load]);

  const setItems = useCallback(
    (fn: (items: Person[]) => Person[]) => setState((s) => (s.data ? { ...s, data: { ...s.data, items: fn(s.data.items) } } : s)),
    [],
  );
  const flow = useRequestFlow(setItems);

  const showMore = async () => {
    if (!state.data?.nextCursor) return;
    setMore(true);
    const p = new URLSearchParams(params);
    p.set("cursor", state.data.nextCursor);
    const r = await api<PeopleResponse>(`/api/people?${p}`);
    setMore(false);
    if (r.ok) setState((s) => (s.data ? { status: "ready", data: { ...r.data, items: [...s.data.items, ...r.data.items] } } : s));
  };

  const clear = () => {
    setQ("");
    setDebounced("");
    setDepartmentId("");
    setYear("");
  };

  const deptName = departments.find((d) => d.id === departmentId)?.name;
  const scope = [deptName, year].filter(Boolean).join(" ");
  const data = state.data;

  return (
    <div className="kc-page kc-page-wide kc-discover">
      <h1 className="kc-page-h1 kc-page-h1-tight">Discover</h1>
      <p className="kc-page-lede">Find students across KU. You only see names, departments and batches.</p>

      <form className="kc-card kc-filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="kc-people-q" className="kc-sr-only">
          Search students by name
        </label>
        <div className="kc-search">
          <Icon name="search" size={20} />
          <input id="kc-people-q" className="kc-input" type="search" placeholder="Search students by name" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={80} />
        </div>
        <div className="kc-filter-row">
          <div className="kc-field">
            <label htmlFor="kc-people-dept" className="kc-label">
              Department
            </label>
            <select id="kc-people-dept" className="kc-input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="kc-field">
            <label htmlFor="kc-people-year" className="kc-label">
              Batch
            </label>
            <select id="kc-people-year" className="kc-input" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">All batches</option>
              {(structure?.intakeYears ?? []).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      <div className="kc-people-banners">{flow.banners}</div>

      {!searching ? (
        <div className="kc-card kc-state">
          <span className="kc-state-icon">
            <Icon name="batch" size={28} />
          </span>
          <h2 className="kc-h2">Meet people outside your batch</h2>
          <p>Search a name, or pick a department to browse. Seniors are often happy to help freshers.</p>
          {departments.length > 0 && (
            <div className="kc-chips">
              {departments.slice(0, 4).map((d) => (
                <button key={d.id} type="button" className="kc-chip" onClick={() => setDepartmentId(d.id)}>
                  {d.name}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : state.status === "error" ? (
        <Notice tone="error" title="Students didn't load.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
            Try again
          </button>
        </Notice>
      ) : !data || (state.status === "loading" && data.items.length === 0) ? (
        <PeopleSkeleton className="kc-person kc-card" />
      ) : data.items.length === 0 ? (
        <div className="kc-card kc-state" role="status">
          <span className="kc-state-icon">
            <Icon name="search" size={26} />
          </span>
          <h2 className="kc-h2">{debounced ? `No one called "${debounced}"${scope ? ` in ${scope}` : ""}` : `No students${scope ? ` in ${scope}` : ""} yet`}</h2>
          <p>Check the spelling, or try a different department or batch.</p>
          <button type="button" className="kc-btn" onClick={clear}>
            Clear filters
          </button>
        </div>
      ) : (
        <section aria-labelledby="kc-people-count" aria-busy={state.status === "loading"}>
          <div className="kc-results-head">
            <p id="kc-people-count" role="status">
              <b>
                {data.total} {data.total === 1 ? "student" : "students"}
              </b>
              {scope && ` in ${scope}`}
            </p>
            <button type="button" className="kc-link kc-link-button" onClick={clear}>
              Clear filters
            </button>
          </div>
          <ul className="kc-people-grid">
            {data.items.map((p) => (
              <PersonRow key={p.id} person={p} onMessage={flow.open} className="kc-person kc-card" />
            ))}
          </ul>
          {data.nextCursor && (
            <p className="kc-people-more">
              <button type="button" className="kc-btn" onClick={() => void showMore()} disabled={more}>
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
