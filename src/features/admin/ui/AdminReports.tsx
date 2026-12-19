"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { postTime } from "@/features/walls/ui/format";
import { SegmentedSwitch } from "@/features/walls/ui/SegmentedSwitch";
import { api } from "@/lib/api-client";
import type { AdminReportsResponse, ReportItem } from "../types";
import { plainDepartment } from "./format";

// S21 Admin · Reports (FR-036, BR-014, AC23, D-225). States: queue · removed (toast) · empty queue, plus
// loading, error and the Resolved tab. No reasons line (Q-01). The server enforces admin-only (AC24).

type Tab = "open" | "resolved";
type ListState = { status: "loading" | "error" | "ready"; data: AdminReportsResponse | null };
type Action = "remove" | "dismiss";

const keyOf = (i: Pick<ReportItem, "targetType" | "targetId">) => `${i.targetType}:${i.targetId}`;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "General wall", "Pharmacy wall", "BSCS 2027 batch wall" (as drawn). */
export function wallLabel(wall: ReportItem["wall"]): string {
  if (wall.scope === "general") return "General wall";
  if (wall.scope === "batch") return `${wall.name} batch wall`;
  return `${plainDepartment(wall.name)} wall`;
}

function doneMessage(item: ReportItem, action: Action): string {
  const what = item.targetType === "post" ? "Post" : "Reply";
  return action === "remove" ? `${what} removed. It's hidden for everyone.` : `Reports dismissed. The ${what.toLowerCase()} stays up.`;
}

export function AdminReports() {
  const [tab, setTab] = useState<Tab>("open");
  const [list, setList] = useState<ListState>({ status: "loading", data: null });
  const [busy, setBusy] = useState<{ key: string; action: Action } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setList((s) => ({ status: "loading", data: s.data }));
    const r = await api<AdminReportsResponse>(`/api/admin/reports?status=${tab}`);
    if (mine !== seq.current) return;
    setList((s) => (r.ok ? { status: "ready", data: r.data } : { status: "error", data: s.data }));
  }, [tab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch when the tab changes
    void load();
  }, [load]);

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    setList((s) => ({ status: "loading", data: s.data ? { ...s.data, items: [] } : null }));
    setFailed(null);
    setTab(next);
  };

  const act = async (item: ReportItem, action: Action) => {
    const key = keyOf(item);
    setBusy({ key, action });
    setFailed(null);
    const r = await api(`/api/admin/reports/${item.targetType}/${item.targetId}/${action}`, { method: "POST" });
    setBusy(null);
    if (!r.ok) {
      setFailed(key);
      return;
    }
    // A removed post hides its replies too, and closes their reports (D-225): drop those cards as well.
    const gone = (i: ReportItem) => keyOf(i) === key || (action === "remove" && item.targetType === "post" && i.postId === item.targetId);
    setList((s) => {
      if (!s.data) return s;
      const items = s.data.items.filter((i) => !gone(i));
      const dropped = s.data.items.length - items.length;
      return { ...s, data: { items, openCount: Math.max(0, s.data.openCount - dropped) } };
    });
    setToast(doneMessage(item, action));
  };

  const data = list.status === "error" && !list.data?.items.length ? null : list.data;
  const openCount = list.data?.openCount ?? 0;
  const options = [
    { value: "open" as const, label: openCount > 0 ? `Open · ${openCount}` : "Open" },
    { value: "resolved" as const, label: "Resolved" },
  ];

  return (
    <div className="kc-page kc-reports-page">
      <div className="kc-reports-head">
        <h1 className="kc-page-h1">Reports</h1>
        <SegmentedSwitch label="Show reports" options={options} value={tab} onChange={changeTab} />
      </div>

      {list.status === "error" && !data ? (
        <Notice tone="error" title="Reports didn't load.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
            Try again
          </button>
        </Notice>
      ) : !data || (list.status === "loading" && data.items.length === 0) ? (
        <div className="kc-report-list" role="status" aria-label="Loading reports">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="kc-card kc-report-card kc-report-skel">
              <span className="kc-skel" style={{ width: "40%", height: 16 }} />
              <span className="kc-skel" style={{ width: "30%", height: 16 }} />
              <span className="kc-skel" style={{ width: "100%", height: 48 }} />
            </div>
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="kc-card kc-state" role="status">
          <span className="kc-state-icon">
            <Icon name="check" size={26} />
          </span>
          <h2 className="kc-h2">{tab === "open" ? "No reports waiting" : "Nothing resolved yet"}</h2>
          <p>{tab === "open" ? "New reports from students show up here." : "Removed and dismissed reports show up here."}</p>
        </div>
      ) : (
        <div className="kc-report-list" aria-busy={list.status === "loading"}>
          {data.items.map((item) => (
            <ReportCard
              key={keyOf(item)}
              item={item}
              busy={busy?.key === keyOf(item) ? busy.action : null}
              disabled={busy !== null}
              failed={failed === keyOf(item)}
              onAct={(action) => void act(item, action)}
            />
          ))}
        </div>
      )}
      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}

function ReportCard({
  item,
  busy,
  disabled,
  failed,
  onAct,
}: {
  item: ReportItem;
  busy: Action | null;
  disabled: boolean;
  failed: boolean;
  onAct: (action: Action) => void;
}) {
  const type = item.targetType === "post" ? "Post" : "Reply";
  const titleId = `kc-report-${item.targetType}-${item.targetId}`;
  return (
    <article className="kc-card kc-report-card" aria-labelledby={titleId}>
      <div className="kc-report-top">
        <span className="kc-report-type">{type}</span>
        <span id={titleId} className="kc-meta kc-report-where">
          <span className="kc-sr-only">{type} on the </span>
          {wallLabel(item.wall)} · {postTime(item.createdAt)}
        </span>
        <span className="kc-pill kc-pill-danger kc-report-count">{plural(item.count, "report")}</span>
      </div>
      <span className="kc-id kc-report-author">
        <span className="kc-initials" aria-hidden="true">
          {initials(item.author.name)}
        </span>
        <span className="kc-id-name">{item.author.name}</span>
        {item.author.status === "banned" && <span className="kc-pill kc-pill-danger">Banned</span>}
      </span>
      <blockquote className="kc-report-excerpt">{item.excerpt}</blockquote>
      {failed && <Notice tone="error" title="That didn't go through. Try again." />}
      <div className="kc-report-actions">
        {item.status === "open" ? (
          <>
            <button type="button" className="kc-btn kc-btn-danger-solid" onClick={() => onAct("remove")} disabled={disabled}>
              {busy === "remove" ? "Removing…" : "Remove content"}
            </button>
            <button type="button" className="kc-btn" onClick={() => onAct("dismiss")} disabled={disabled}>
              {busy === "dismiss" ? "Dismissing…" : "Dismiss"}
            </button>
          </>
        ) : (
          <span className={`kc-pill ${item.status === "removed" ? "kc-pill-danger" : "kc-pill-ok"}`}>
            {item.status === "removed" ? "Removed" : "Dismissed"}
          </span>
        )}
        <Link href={`/admin/users?user=${item.author.id}`} className="kc-link kc-report-author-link">
          View author<span className="kc-sr-only">: {item.author.name}</span>
        </Link>
      </div>
    </article>
  );
}
