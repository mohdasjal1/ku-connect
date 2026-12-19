"use client";

import { useCallback, useEffect, useState } from "react";
import { firstName } from "@/features/messaging/ui/format";
import { useSession } from "@/features/shell/session";
import { loadBatch, loadBatchPosts, loadDepartmentPosts, loadRequests, loadSavedTrip } from "../api";
import { batchmatesSentence, countdownSentence, daysUntil, greeting } from "../format";
import type { Section } from "../types";
import { HomeView, type SectionKey } from "./HomeView";

// S05 Home (T-13). Reads each card's source in the browser through /api (Hybrid C), like the other app
// pages, so the shell never waits on it. Each card loads, fails and retries on its own.

/** Runs `load` when `key` changes (null = not ready yet, stays loading). Returns the section and a retry. */
function useSection<T>(key: string | null, load: () => Promise<T>): [Section<T>, () => void] {
  const [state, setState] = useState<{ key: string | null; attempt: number; section: Section<T> }>({ key, attempt: 0, section: { status: "loading" } });
  const [attempt, setAttempt] = useState(0);

  // Reset to loading when the input or the attempt changes (render-time update, no effect cascade).
  if (state.key !== key || state.attempt !== attempt) setState({ key, attempt, section: { status: "loading" } });

  useEffect(() => {
    if (key === null) return;
    let live = true;
    load().then(
      (data) => live && setState((s) => ({ ...s, section: { status: "ready", data } })),
      () => live && setState((s) => ({ ...s, section: { status: "error" } })),
    );
    return () => {
      live = false;
    };
    // `load` is recreated each render; `key` and `attempt` say when to read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return [state.section, useCallback(() => setAttempt((a) => a + 1), [])];
}

export function Home({ now }: { now?: Date } = {}) {
  const { session, refreshPending } = useSession();
  const me = session.status === "signed-in" ? session.me : null;

  const [batch, retryBatch] = useSection("batch", loadBatch);
  const [requests, retryRequests] = useSection("requests", loadRequests);
  const [trip, retryTrip] = useSection("trip", loadSavedTrip);
  const batchId = batch.status === "ready" ? (batch.data?.id ?? null) : null;
  const deptId = me?.department?.id ?? null;
  const [batchPosts, retryBatchPosts] = useSection(batchId, () => loadBatchPosts(batchId!));
  const [deptPosts, retryDeptPosts] = useSection(deptId, () => loadDepartmentPosts(deptId!));

  const onRetry = (key: SectionKey) => {
    if (key === "requests") {
      refreshPending();
      retryRequests();
    } else ({ batch: retryBatch, trip: retryTrip, batchPosts: retryBatchPosts, deptPosts: retryDeptPosts })[key]();
  };

  // Read the clock only once signed in: that render happens in the browser, never while Next prerenders.
  const clock = me ? (now ?? new Date()) : null;
  const lede = [
    clock && countdownSentence(daysUntil(process.env.NEXT_PUBLIC_CLASSES_START_DATE, clock)),
    batchmatesSentence(batch.status === "ready" ? batch.data?.memberCount : undefined),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <HomeView
      heading={me && clock ? `${greeting(clock)}, ${firstName(me.name)}` : null}
      lede={lede || null}
      batch={batch}
      requests={requests}
      batchPosts={batchPosts}
      deptPosts={deptPosts}
      trip={trip}
      onRetry={onRetry}
      now={now}
    />
  );
}
