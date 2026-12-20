"use client";

import "./trip.css";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { Direction, PlanResult } from "../types";
import { AreaCombobox, type AreaItem } from "./AreaCombobox";
import { DirectionSwitch } from "./DirectionSwitch";
import { routeLayers } from "./map-layers";
import { RouteLeg } from "./RouteLeg";
import { TripMapLazy } from "./TripMapLazy";
import { TripOptionCard } from "./TripOptionCard";

// S14 Trip planner (T-12): form, option cards and map, for visitors and students (FR-026…FR-031).
// Plans automatically once there is a start and a department; a new direction or department plans again.
// Students keep one private saved trip (home + department, BR-018); visitors are asked to sign up (AC21).

type From = { kind: "area"; id: string; name: string } | { kind: "pin"; lat: number; lng: number; label: string };
type Destination = { departmentId: string; name: string; hasWalkingData: boolean };
type Saved = { home: { lat: number; lng: number; label: string | null } | null; departmentId: string | null };

type Inputs = { from: From | null; departmentId: string; direction: Direction };

type View =
  | { s: "idle" }
  | { s: "loading" }
  | { s: "done"; result: PlanResult }
  | { s: "unrecognized" }
  | { s: "error"; message: string };

const DRAFT_KEY = "kc-trip-draft";
const PIN_LABEL = "Dropped pin";

function homePoint(result: PlanResult, direction: Direction): { lat: number; lng: number } | null {
  const legs = result.options[0]?.legs;
  if (!legs?.length) return null;
  const p = direction === "to_ku" ? legs[0].path?.[0] : legs.at(-1)!.path?.at(-1);
  return p ? { lat: p[0], lng: p[1] } : null;
}

export function TripPlanner() {
  const { session } = useSession();
  const student = session.status === "signed-in" && session.me.role === "STUDENT";
  const visitor = session.status === "visitor";

  const [direction, setDirection] = useState<Direction>("to_ku");
  const [text, setText] = useState("");
  const [from, setFrom] = useState<From | null>(null);
  const [departmentId, setDepartmentId] = useState("");
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [areaNames, setAreaNames] = useState<string[]>([]);
  const [pinMode, setPinMode] = useState(false);
  const [view, setView] = useState<View>({ s: "idle" });
  const [selected, setSelected] = useState(0);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [saveState, setSaveState] = useState<{ busy: boolean; message: string | null; error: string | null }>({ busy: false, message: null, error: null });
  const mapRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const run = useCallback(async ({ from, departmentId, direction }: Inputs) => {
    if (!from || !departmentId) return;
    const mine = ++seq.current;
    setView({ s: "loading" });
    setSaveState({ busy: false, message: null, error: null });
    const body = { from: from.kind === "area" ? { areaId: from.id } : { lat: from.lat, lng: from.lng }, departmentId, direction };
    const r = await api<PlanResult>("/api/trip/plan", { method: "POST", json: body });
    if (mine !== seq.current) return;
    if (r.ok) {
      setSelected(0);
      setView({ s: "done", result: r.data });
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ from, departmentId, direction }));
      } catch {
        /* storage full or blocked: nothing to keep */
      }
    } else if (r.error.code === "AREA_NOT_RECOGNIZED") setView({ s: "unrecognized" });
    else setView({ s: "error", message: r.error.message });
  }, []);

  // Departments for "To" and area names for the not-covered message.
  useEffect(() => {
    void api<{ items: Destination[] }>("/api/trip/destinations").then((r) => r.ok && setDestinations(r.data.items));
    void api<{ items: AreaItem[] }>("/api/trip/areas").then((r) => r.ok && setAreaNames(r.data.items.map((a) => a.name)));
  }, []);

  // Start values: a student's saved trip, else this tab's last plan (kept while a visitor signs up), else own department.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || session.status === "loading") return;
    started.current = true;
    const ownDept = session.status === "signed-in" ? session.me.department?.id ?? "" : "";
    const draft = (() => {
      try {
        return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as Inputs | null;
      } catch {
        return null;
      }
    })();
    const apply = (next: Inputs) => {
      setFrom(next.from);
      if (next.from) setText(next.from.kind === "area" ? next.from.name : next.from.label);
      setDepartmentId(next.departmentId);
      setDirection(next.direction);
      void run(next);
    };
    const fromDraft = (): Inputs => draft ?? { from: null, departmentId: ownDept, direction: "to_ku" };
    // Read in a callback (never during render), so the server render and the first client render match.
    void (student ? api<Saved>("/api/trip/saved") : Promise.resolve(null)).then((r) => {
      if (r?.ok) setSaved(r.data);
      if (r?.ok && r.data.home) {
        const label = r.data.home.label ?? PIN_LABEL;
        apply({ from: { kind: "pin", lat: r.data.home.lat, lng: r.data.home.lng, label }, departmentId: r.data.departmentId ?? ownDept, direction: "to_ku" });
      } else apply(fromDraft());
    });
  }, [session, student, run]);

  /** Change one input and plan again with the new values. */
  const update = (change: Partial<Inputs>) => {
    const next = { from, departmentId, direction, ...change };
    if (change.from !== undefined) setFrom(change.from);
    if (change.departmentId !== undefined) setDepartmentId(change.departmentId);
    if (change.direction !== undefined) setDirection(change.direction);
    void run(next);
  };

  const result = view.s === "done" ? view.result : null;
  const option = result?.options[selected] ?? null;
  const layers = useMemo(() => {
    if (!result) return null;
    if (!result.covered) return result.gateWalk ? routeLayers([result.gateWalk]) : null;
    return option ? routeLayers(option.legs) : null;
  }, [result, option]);

  const showMap = pinMode || view.s === "loading" || !!result;

  const startPinMode = () => {
    setPinMode((on) => !on);
    setTimeout(() => mapRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }), 0);
  };

  const onPin = (p: { lat: number; lng: number }) => {
    setPinMode(false);
    setText(PIN_LABEL);
    update({ from: { kind: "pin", lat: p.lat, lng: p.lng, label: PIN_LABEL } });
  };

  // The saved trip is the one on screen when its home and department match.
  const home = result ? (from?.kind === "pin" ? { lat: from.lat, lng: from.lng } : homePoint(result, direction)) : null;
  const isSaved =
    !!saved?.home && !!home && Math.abs(saved.home.lat - home.lat) < 1e-6 && Math.abs(saved.home.lng - home.lng) < 1e-6 && saved.departmentId === departmentId;

  const save = async () => {
    if (!home || !from) return;
    setSaveState({ busy: true, message: null, error: null });
    const label = from.kind === "area" ? from.name : from.label;
    const r = await api<Saved>("/api/trip/saved", { method: "PUT", json: { lat: home.lat, lng: home.lng, label, departmentId } });
    if (r.ok) {
      setSaved(r.data);
      setSaveState({ busy: false, message: null, error: null });
    } else setSaveState({ busy: false, message: null, error: r.error.message });
  };

  const remove = async () => {
    setSaveState({ busy: true, message: null, error: null });
    const r = await api("/api/trip/saved", { method: "DELETE" });
    if (r.ok) {
      setSaved({ home: null, departmentId: null });
      setSaveState({ busy: false, message: "Saved trip removed.", error: null });
    } else setSaveState({ busy: false, message: null, error: r.error.message });
  };

  const phase1 = areaNames.length ? `${areaNames.slice(0, -1).join(", ")} and ${areaNames.at(-1)}` : "a few areas";

  return (
    <div className="kc-trip">
      <h1 className="kc-page-h1 kc-page-h1-tight">Trip planner</h1>
      <p className="kc-trip-lead">Door to department: chingchi, bus, KU point and the walk from the gate.</p>

      <div className="kc-trip-grid">
        <div className="kc-trip-main">
          <section className="kc-card kc-trip-form" aria-label="Trip details">
            <DirectionSwitch value={direction} onChange={(d) => update({ direction: d })} />
            <AreaCombobox
              value={text}
              onText={setText}
              onPick={(a) => {
                setText(a.name);
                update({ from: { kind: "area", id: a.id, name: a.name } });
              }}
              onUnrecognized={() => {
                seq.current++;
                setView({ s: "unrecognized" });
              }}
              onDropPin={startPinMode}
              pinMode={pinMode}
            />
            <SelectField
              label="To"
              value={departmentId}
              onChange={(e) => update({ departmentId: e.target.value })}
              placeholder={departmentId ? undefined : "Choose a department"}
              options={destinations.map((d) => ({ value: d.departmentId, label: d.name }))}
            />
          </section>

          <section className="kc-trip-results" aria-label="Route options" aria-busy={view.s === "loading"}>
            {view.s === "idle" && !from && (
              <div className="kc-card kc-trip-empty">
                <Icon name="pin" size={32} />
                <h2>Where are you coming from?</h2>
                <p>Type your area or drop a pin. We plan every leg to your department.</p>
              </div>
            )}

            {view.s === "idle" && from && !departmentId && <Notice title="Choose a department">Pick where you are going in “To”.</Notice>}

            {view.s === "loading" && (
              <div role="status" aria-label="Planning your trip" className="kc-trip-skels">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="kc-card kc-trip-skel" aria-hidden="true">
                    <span className="kc-skel" style={{ width: "40%" }} />
                    <span className="kc-skel kc-trip-skel-big" />
                    <span className="kc-skel" style={{ width: "100%" }} />
                  </div>
                ))}
              </div>
            )}

            {view.s === "unrecognized" && (
              <Notice title="Area not recognized, drop a pin">
                We could not find that area. Choose one from the list, or drop a pin on the map.
                <div className="kc-trip-notice-act">
                  <Button size="sm" onClick={startPinMode}>
                    Drop a pin
                  </Button>
                </div>
              </Notice>
            )}

            {view.s === "error" && (
              <Notice tone="error" title="We couldn't plan this trip">
                {view.message}
                <div className="kc-trip-notice-act">
                  <Button size="sm" onClick={() => void run({ from, departmentId, direction })}>
                    Try again
                  </Button>
                </div>
              </Notice>
            )}

            {result && !result.covered && (
              <>
                <div className="kc-card kc-trip-uncovered">
                  <h2>
                    <Icon name="alert" size={24} strokeWidth={2} />
                    {from?.kind === "area" ? `We don't cover ${from.name} yet` : "We don't cover this area yet"}
                  </h2>
                  <p>
                    Phase 1 covers {phase1}. {result.gateWalk ? "Here's the part we do know: the walk from the gate." : "Walking directions for this department are coming soon."}
                  </p>
                </div>
                {result.gateWalk && (
                  <div className="kc-card kc-trip-opt is-selected">
                    <ul className="kc-legs">
                      <RouteLeg leg={result.gateWalk} />
                    </ul>
                  </div>
                )}
              </>
            )}

            {result?.covered && (
              <>
                {result.notice && <Notice title={result.notice} />}
                {result.options.length === 0 ? (
                  <Notice title="No route found">We could not find a route for this trip yet. Try another start point.</Notice>
                ) : (
                  <div className="kc-trip-opts">
                    {result.options.map((o, i) => (
                      <TripOptionCard key={o.rank} option={o} selected={i === selected} onSelect={() => setSelected(i)} />
                    ))}
                  </div>
                )}

                {result.options.length > 0 && student && (
                  <div className="kc-trip-save" aria-live="polite">
                    {isSaved ? (
                      <Notice tone="ok" title="Saved. It shows on Home. Your home area stays private.">
                        <div className="kc-trip-notice-act">
                          <Button size="sm" loading={saveState.busy} onClick={() => void remove()}>
                            Remove saved trip
                          </Button>
                        </div>
                      </Notice>
                    ) : (
                      <>
                        {saveState.message && <p className="kc-trip-save-msg">{saveState.message}</p>}
                        <Button variant="primary" block loading={saveState.busy} loadingLabel="Saving…" onClick={() => void save()}>
                          <Icon name="pin" size={20} />
                          Save as my trip
                        </Button>
                      </>
                    )}
                    {saveState.error && <Notice tone="error" title="We couldn't change your saved trip">{saveState.error}</Notice>}
                  </div>
                )}

                {result.options.length > 0 && visitor && (
                  <section className="kc-trip-visitor" aria-labelledby="kc-trip-keep">
                    <h2 id="kc-trip-keep">Want to keep this trip?</h2>
                    <p>Sign up to save it. Your home area is never shown to other students.</p>
                    <div className="kc-trip-visitor-act">
                      <ButtonLink href="/signup" variant="primary" size="sm">
                        Sign up to save
                      </ButtonLink>
                      <Link href="/login">Already have an account? Log in</Link>
                    </div>
                  </section>
                )}

                <p className="kc-trip-foot">Times and fares are estimates. Legs checked in 2024 or earlier may have changed. Tell us on the general wall if something is wrong.</p>
              </>
            )}
          </section>
        </div>

        {showMap && (
          <section className="kc-card kc-trip-map" ref={mapRef} aria-labelledby="kc-trip-map-h">
            <div className="kc-trip-map-head">
              <h2 id="kc-trip-map-h" className="kc-trip-map-title">
                Route map
              </h2>
              <p className="kc-trip-map-sub">
                {option ? `Option ${option.rank} · ${option.totalMinutes} min` : result && !result.covered ? "Walk from the gate" : pinMode ? "Choose your start" : "Planning…"}
              </p>
              <ul className="kc-trip-legend" aria-label="Map key">
                <li>
                  <span className="kc-legend-line" aria-hidden="true" />
                  Bus, point or chingchi
                </li>
                <li>
                  <span className="kc-legend-line kc-legend-dash" aria-hidden="true" />
                  Walk
                </li>
                <li>
                  <span className="kc-legend-dot kc-legend-start" aria-hidden="true" />
                  Start
                </li>
                <li>
                  <span className="kc-legend-dot kc-legend-end" aria-hidden="true" />
                  Destination
                </li>
              </ul>
            </div>
            {pinMode && (
              <p className="kc-trip-pin-hint" role="status">
                Tap the map to set your start.
              </p>
            )}
            <TripMapLazy layers={layers} pinMode={pinMode} onPin={onPin} label={option ? `Map of option ${option.rank}` : "Trip map"} />
            <p className="kc-trip-map-note">Route drawn stop to stop, not along the road.</p>
          </section>
        )}
      </div>
    </div>
  );
}
