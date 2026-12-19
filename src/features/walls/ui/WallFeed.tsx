"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { api } from "@/lib/api-client";
import type { PostSummary, WallListResponse } from "../types";
import { PostCard } from "./PostCard";
import { SegmentedSwitch } from "./SegmentedSwitch";

// One wall's feed (S06 batch wall, S10 General / department): sort, search (title and tags, AC9),
// cards, "Show more" by cursor, and every list state (StateBlock rules): skeleton, empty, no results,
// error with Try again. 403 NO_ACCESS goes to the page (S25, AC4): no post is ever shown.

const PAGE = 20;
const DEBOUNCE_MS = 300;
const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "top", label: "Most upvoted" },
] as const;
type Sort = (typeof SORTS)[number]["value"];

type State =
  | { status: "loading"; data: WallListResponse | null }
  | { status: "ready"; data: WallListResponse }
  | { status: "error"; data: WallListResponse | null };

export function WallFeed({
  endpoint,
  newPostHref,
  askLabel,
  withDepartment,
  canVote,
  empty,
  onNoAccess,
  onWall,
}: {
  /** null while the page still waits for the session (which wall is "mine"). */
  endpoint: string | null;
  newPostHref: string | null;
  /** "Ask on the general wall" (no-results action). */
  askLabel: string;
  withDepartment: boolean;
  canVote: boolean;
  /** The wall's own empty state (S06 "Day zero"). */
  empty: ReactNode;
  onNoAccess?: () => void;
  onWall?: (wall: WallListResponse["wall"]) => void;
}) {
  const [sort, setSort] = useState<Sort>("newest");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [state, setState] = useState<State>({ status: "loading", data: null });
  const [more, setMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const seq = useRef(0);
  const searchId = useId();
  const noAccess = useRef(onNoAccess);
  const wallCb = useRef(onWall);
  useEffect(() => {
    noAccess.current = onNoAccess;
    wallCb.current = onWall;
  });

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const query = useCallback(
    (cursor?: string) => {
      const p = new URLSearchParams({ sort, limit: String(PAGE) });
      if (debounced) p.set("q", debounced);
      if (cursor) p.set("cursor", cursor);
      return `${endpoint}?${p}`;
    },
    [endpoint, sort, debounced],
  );

  const load = useCallback(async () => {
    if (!endpoint) return;
    const mine = ++seq.current;
    setState((s) => ({ status: "loading", data: s.data }));
    const r = await api<WallListResponse>(query());
    if (mine !== seq.current) return; // a newer sort or search already started
    if (r.ok) {
      wallCb.current?.(r.data.wall);
      return setState({ status: "ready", data: r.data });
    }
    if (r.status === 403) noAccess.current?.();
    setState((s) => ({ status: "error", data: s.data }));
  }, [endpoint, query]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch when sort or search changes
    void load();
  }, [load]);

  const showMore = async () => {
    if (state.status !== "ready" || !state.data.nextCursor) return;
    const mine = seq.current;
    setMore(true);
    const r = await api<WallListResponse>(query(state.data.nextCursor));
    setMore(false);
    if (mine !== seq.current) return;
    if (!r.ok) return setToast("More posts didn't load. Try again.");
    setState((s) => (s.data ? { status: "ready", data: { ...r.data, items: dedupe([...s.data.items, ...r.data.items]) } } : s));
  };

  const data = state.data;
  const busy = state.status === "loading";
  return (
    <>
      <div className="kc-wall-tools">
        <SegmentedSwitch label="Sort posts" options={SORTS} value={sort} onChange={setSort} />
        <div className="kc-search">
          <Icon name="search" size={20} />
          <label htmlFor={searchId} className="kc-sr-only">
            Search titles and tags
          </label>
          <input
            id={searchId}
            className="kc-input"
            type="search"
            placeholder="Search titles and tags"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
            maxLength={100}
          />
        </div>
      </div>

      {state.status === "error" && data && (
        <Notice tone="error" title="We couldn't load the wall.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
            Try again
          </button>
        </Notice>
      )}
      {state.status === "error" && !data ? (
        <section className="kc-card kc-wall-state" role="alert">
          <span className="kc-wall-state-icon kc-wall-state-icon-warn">
            <Icon name="wifi" size={36} />
          </span>
          <h2>We couldn&apos;t load the wall.</h2>
          <p>Check your connection and try again. Your draft posts are safe.</p>
          <button type="button" className="kc-btn" onClick={() => void load()}>
            Try again
          </button>
        </section>
      ) : !data ? (
        <FeedSkeleton />
      ) : data.items.length === 0 ? (
        debounced ? (
          <section className="kc-card kc-wall-state" role="status">
            <span className="kc-wall-state-icon">
              <Icon name="search" size={36} />
            </span>
            <h2>No posts match &quot;{debounced}&quot;</h2>
            <p>Try another word, or ask it yourself. Someone has probably wondered the same.</p>
            {newPostHref && (
              <Link href={newPostHref} className="kc-btn kc-btn-primary">
                {askLabel}
              </Link>
            )}
          </section>
        ) : (
          empty
        )
      ) : (
        <>
          <ul className="kc-wall-feed" aria-busy={busy} aria-label="Posts">
            {data.items.map((p) => (
              <li key={p.id}>
                <PostCard post={p} q={debounced || undefined} canVote={canVote} withDepartment={withDepartment} onError={setToast} />
              </li>
            ))}
          </ul>
          {data.nextCursor ? (
            <div className="kc-wall-more">
              <button type="button" className="kc-btn" onClick={() => void showMore()} disabled={more} aria-label="Show more posts">
                {more ? "Loading…" : "Show more"}
              </button>
            </div>
          ) : (
            <p className="kc-wall-end">You&apos;ve reached the first post on this wall.</p>
          )}
        </>
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function dedupe(items: PostSummary[]): PostSummary[] {
  const seen = new Set<string>();
  return items.filter((p) => !seen.has(p.id) && seen.add(p.id));
}

export function FeedSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="kc-wall-feed" aria-busy="true" aria-label="Loading posts">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="kc-card kc-post-skel">
          <span className="kc-skel" style={{ width: 48, height: 44 }} />
          <div>
            <span className="kc-skel" style={{ width: "60%", height: 18 }} />
            <span className="kc-skel" style={{ width: "95%" }} />
            <span className="kc-skel" style={{ width: "80%" }} />
            <span className="kc-skel" style={{ width: "40%", marginTop: 8 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
