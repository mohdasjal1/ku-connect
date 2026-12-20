"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { api } from "@/lib/api-client";
import type { AdminUserDetail, AdminUserDetailResponse, AdminUserRow, AdminUsersResponse } from "../types";
import { departmentBatch, reportsLine, shortDate, statusPill } from "./format";

// S20 Admin · Users (FR-035, FR-004, AC22). States: user list · user detail · ban confirm · banned,
// plus loading, empty, error. Desktop: table + detail panel side by side. Phone: list, then detail.
// The server enforces admin-only (AC24); this screen only renders inside AdminGate.

const PAGE = 20;
const DEBOUNCE_MS = 300;
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "banned", label: "Banned" },
  { value: "reported", label: "Reported" },
] as const;
/** Ids are UUIDs; anything else in `?user=` is ignored (the API would answer 404 anyway). */
const USER_ID = /^[\w-]{1,64}$/;
export const BAN_HELP = 'Banned users can\'t log in. Their content stays, shown as "Removed user".';

type ListState = { status: "loading" | "error" | "ready"; data: AdminUsersResponse | null };
type DetailState = { status: "loading" | "error" | "ready"; user: AdminUserDetail | null };

export function AdminUsers() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [list, setList] = useState<ListState>({ status: "loading", data: null });
  const [more, setMore] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailState>({ status: "loading", user: null });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const listSeq = useRef(0);
  const detailSeq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const params = useCallback(
    (cursor?: string) => {
      const p = new URLSearchParams({ limit: String(PAGE) });
      if (debounced) p.set("q", debounced);
      if (status) p.set("status", status);
      if (cursor) p.set("cursor", cursor);
      return p;
    },
    [debounced, status],
  );

  const loadList = useCallback(async () => {
    const mine = ++listSeq.current;
    setList((s) => ({ status: "loading", data: s.data }));
    const r = await api<AdminUsersResponse>(`/api/admin/users?${params()}`);
    if (mine !== listSeq.current) return;
    setList((s) => (r.ok ? { status: "ready", data: r.data } : { status: "error", data: s.data }));
  }, [params]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch when the search or filter changes
    void loadList();
  }, [loadList]);

  const loadDetail = useCallback(async (id: string) => {
    const mine = ++detailSeq.current;
    setDetail((d) => ({ status: "loading", user: d.user?.id === id ? d.user : null }));
    const r = await api<AdminUserDetailResponse>(`/api/admin/users/${id}`);
    if (mine !== detailSeq.current) return;
    setDetail(r.ok ? { status: "ready", user: r.data.user } : { status: "error", user: null });
  }, []);

  const open = (id: string) => {
    setSelected(id);
    setActionError(null);
    void loadDetail(id);
  };

  // `/admin/users?user={id}` (S21 "View author", T-16): open that user's details on load.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("user");
    if (!id || !USER_ID.test(id)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time deep link read on mount
    setSelected(id);
    void loadDetail(id);
  }, [loadDetail]);

  const showMore = async () => {
    if (!list.data?.nextCursor) return;
    setMore(true);
    const r = await api<AdminUsersResponse>(`/api/admin/users?${params(list.data.nextCursor)}`);
    setMore(false);
    if (r.ok) setList((s) => (s.data ? { status: "ready", data: { ...r.data, items: [...s.data.items, ...r.data.items] } } : s));
  };

  const setBan = async (user: AdminUserDetail, ban: boolean) => {
    setBusy(true);
    setActionError(null);
    const r = await api<{ status: "active" | "banned" }>(`/api/admin/users/${user.id}/${ban ? "ban" : "unban"}`, { method: "POST" });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) {
      setActionError(ban ? "The ban didn't go through. Try again." : "The unban didn't go through. Try again.");
      return;
    }
    const next = r.data.status;
    setList((s) => (s.data ? { ...s, data: { ...s.data, items: s.data.items.map((i) => (i.id === user.id ? { ...i, status: next } : i)) } } : s));
    setDetail({ status: "ready", user: { ...user, status: next, bannedAt: next === "banned" ? new Date().toISOString() : null } });
    setToast(next === "banned" ? `${user.name} is banned` : `${user.name} is unbanned`);
  };

  const data = list.data;
  const user = detail.user;

  return (
    <div className={`kc-page kc-admin-users${selected ? " has-detail" : ""}`}>
      <h1 className="kc-page-h1">Users</h1>
      <div className="kc-admin-grid">
        <div className="kc-admin-list">
          <div className="kc-admin-filters">
            <div className="kc-search">
              <Icon name="search" size={20} />
              <label htmlFor="kc-admin-q" className="kc-sr-only">
                Search by name or email
              </label>
              <input id="kc-admin-q" className="kc-input" type="search" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={120} />
            </div>
            <label htmlFor="kc-admin-status" className="kc-sr-only">
              Status
            </label>
            <select id="kc-admin-status" className="kc-input kc-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {list.status === "error" && !data ? (
            <Notice tone="error" title="Users didn't load.">
              <button type="button" className="kc-link kc-link-button" onClick={() => void loadList()}>
                Try again
              </button>
            </Notice>
          ) : !data ? (
            <div className="kc-card kc-admin-table-card" role="status" aria-label="Loading users">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="kc-admin-skel-row">
                  <span className="kc-initials kc-skel-circle" />
                  <span className="kc-skel" style={{ width: "45%", height: 16 }} />
                </div>
              ))}
            </div>
          ) : data.items.length === 0 ? (
            <div className="kc-card kc-state" role="status">
              <span className="kc-state-icon">
                <Icon name="user" size={26} />
              </span>
              <h2 className="kc-h2">{debounced || status ? "No users match" : "No students yet"}</h2>
              <p>{debounced || status ? "Try another name or email, or a different status." : "Students show up here when they sign up."}</p>
            </div>
          ) : (
            <>
              <div className="kc-card kc-admin-table-card">
                <table className="kc-admin-table" aria-busy={list.status === "loading"}>
                  <caption className="kc-sr-only">Students. Choose a name to see details.</caption>
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col" className="kc-col-wide">
                        Email
                      </th>
                      <th scope="col" className="kc-col-mid">Department · batch</th>
                      <th scope="col" className="kc-col-wide">
                        Joined
                      </th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((row) => (
                      <UserRow key={row.id} row={row} selected={row.id === selected} onOpen={open} />
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="kc-meta kc-admin-count" role="status">
                {data.total.toLocaleString("en-US")} {data.total === 1 ? "student" : "students"} · showing {data.items.length}
                {data.nextCursor && (
                  <>
                    {" · "}
                    <button type="button" className="kc-link kc-link-button" onClick={() => void showMore()} disabled={more}>
                      {more ? "Loading…" : "Show more"}
                    </button>
                  </>
                )}
              </p>
            </>
          )}
        </div>

        <section className="kc-card kc-admin-detail" aria-label={user ? `Details: ${user.name}` : "User details"}>
          {selected && (
            <button type="button" className="kc-link kc-link-button kc-admin-back" onClick={() => setSelected(null)}>
              <Icon name="back" size={18} /> All users
            </button>
          )}
          {!selected ? (
            <p className="kc-meta kc-admin-pick">Choose a student to see their details and fee voucher.</p>
          ) : detail.status === "error" ? (
            <Notice tone="error" title="These details didn't load.">
              <button type="button" className="kc-link kc-link-button" onClick={() => void loadDetail(selected)}>
                Try again
              </button>
            </Notice>
          ) : !user ? (
            <div role="status" aria-label="Loading details" className="kc-admin-detail-skel">
              <span className="kc-initials kc-skel-circle" />
              <span className="kc-skel" style={{ width: "60%", height: 20 }} />
            </div>
          ) : (
            <UserDetail
              key={`${user.id}:${user.voucher?.url ?? ""}`}
              user={user}
              busy={busy}
              error={actionError}
              onBan={() => setConfirm(true)}
              onUnban={() => void setBan(user, false)}
              onReload={() => void loadDetail(user.id)}
            />
          )}
        </section>
      </div>

      {user && (
        <Dialog
          open={confirm}
          onClose={() => setConfirm(false)}
          title={`Ban ${user.name}?`}
          actions={
            <>
              <button type="button" className="kc-btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button type="button" className="kc-btn kc-btn-danger-solid" onClick={() => void setBan(user, true)} disabled={busy}>
                {busy ? "Banning…" : "Ban user"}
              </button>
            </>
          }
        >
          <p>They won&apos;t be able to log in. Their posts, replies and messages stay, shown as &quot;Removed user&quot;.</p>
          <p className="kc-meta">You can unban them later from this page.</p>
        </Dialog>
      )}
      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}

/** Lets a long email wrap at the @ rather than mid-word. */
function splitEmail(email: string) {
  const at = email.indexOf("@");
  if (at <= 0) return email;
  return (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  );
}

function UserRow({ row, selected, onOpen }: { row: AdminUserRow; selected: boolean; onOpen: (id: string) => void }) {
  const pill = statusPill(row);
  return (
    <tr className={selected ? "is-selected" : undefined} onClick={() => onOpen(row.id)}>
      <td>
        <span className="kc-admin-name">
          <span className="kc-initials" aria-hidden="true">
            {initials(row.name)}
          </span>
          <button
            type="button"
            className="kc-admin-open"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(row.id);
            }}
            {...(selected ? { "aria-current": "true" as const } : {})}
          >
            {row.name}
          </button>
        </span>
      </td>
      <td className="kc-col-wide kc-admin-email">{splitEmail(row.email)}</td>
      <td className="kc-col-mid">{departmentBatch(row)}</td>
      <td className="kc-col-wide">{shortDate(row.createdAt)}</td>
      <td>
        <span className={`kc-pill kc-pill-${pill.tone}`}>{pill.label}</span>
      </td>
    </tr>
  );
}

function UserDetail({
  user,
  busy,
  error,
  onBan,
  onUnban,
  onReload,
}: {
  user: AdminUserDetail;
  busy: boolean;
  error: string | null;
  onBan: () => void;
  onUnban: () => void;
  onReload: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const voucher = user.voucher;
  return (
    <>
      <div className="kc-admin-who">
        <span className="kc-initials" aria-hidden="true">
          {initials(user.name)}
        </span>
        <div>
          <h2 className="kc-h2">{user.name}</h2>
          <p className="kc-meta">{user.email}</p>
        </div>
      </div>
      <dl className="kc-admin-facts">
        <div>
          <dt>Department · batch</dt>
          <dd>{departmentBatch(user)}</dd>
        </div>
        <div>
          <dt>Joined</dt>
          <dd>{shortDate(user.createdAt)}</dd>
        </div>
        <div>
          <dt>Reports against</dt>
          <dd className="kc-admin-reports">
            <span>{reportsLine(user.reports)}</span>
            {user.reportCount > 0 && (
              <Link href="/admin/reports" className="kc-btn kc-btn-sm" aria-label="View reports">
                View
              </Link>
            )}
          </dd>
        </div>
      </dl>

      <h3 className="kc-admin-kicker">Fee voucher</h3>
      {!voucher ? (
        <p className="kc-meta kc-admin-voucher-none">No voucher on file.</p>
      ) : !voucher.url || broken ? (
        <Notice tone="error" title="The voucher couldn't be shown.">
          The link may have expired.{" "}
          <button
            type="button"
            className="kc-link kc-link-button"
            onClick={() => {
              setBroken(false);
              onReload();
            }}
          >
            Reload
          </button>
        </Notice>
      ) : voucher.mimeType === "application/pdf" ? (
        <a className="kc-btn kc-admin-voucher-pdf" href={voucher.url} target="_blank" rel="noopener noreferrer">
          <Icon name="file" size={20} /> Open the voucher (PDF)
        </a>
      ) : (
        <a className="kc-admin-voucher" href={voucher.url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
          <img src={voucher.url} alt={`Fee voucher uploaded by ${user.name}`} onError={() => setBroken(true)} />
        </a>
      )}

      {error && <Notice tone="error" title={error} />}
      {user.status === "banned" ? (
        <div className="kc-admin-banned">
          <p>
            <b>Banned{user.bannedAt ? ` ${shortDate(user.bannedAt)}` : ""}</b>
          </p>
          <button type="button" className="kc-btn" onClick={onUnban} disabled={busy}>
            {busy ? "Unbanning…" : "Unban"}
          </button>
        </div>
      ) : (
        <button type="button" className="kc-btn kc-btn-block kc-btn-danger-solid" onClick={onBan}>
          Ban user
        </button>
      )}
      <p className="kc-meta kc-admin-help">{BAN_HELP}</p>
    </>
  );
}
