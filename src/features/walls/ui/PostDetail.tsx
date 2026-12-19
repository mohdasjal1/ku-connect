"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { NoAccess } from "@/components/shell/NoAccess";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { PostWithReplies, Reply } from "../types";
import { sortReplies, wallBackLabel, wallHref, type ReplyOrder } from "./format";
import { Menu, type MenuItem } from "./Menu";
import { AuthorLine, PostLabels } from "./PostCard";
import { ReplyComposer } from "./ReplyComposer";
import { ReplyItem, type ReplyActions } from "./ReplyThread";
import { SegmentedSwitch } from "./SegmentedSwitch";
import { VoteButton } from "./VoteButton";

// S08 Post detail (FR-020…FR-025, AC6, AC7, AC8). The server enforces every rule; this screen only
// offers what the rules allow and shows the server's answer. Removed post (404) → "This post was removed";
// another wall's post (403) → S25. The admin reads only (D-219).

const ORDERS = [
  { value: "top", label: "Top" },
  { value: "newest", label: "Newest" },
] as const;

const REPORTED = "Reported. The admin will take a look.";

type Load =
  | { status: "loading" }
  | { status: "ready"; post: PostWithReplies }
  | { status: "removed" }
  | { status: "no-access" }
  | { status: "error" };

type Confirm = { kind: "post" } | { kind: "reply"; reply: Reply } | null;

export function PostDetail({ postId }: { postId: string }) {
  const router = useRouter();
  const { session } = useSession();
  const readOnly = session.me?.role !== "STUDENT";
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [order, setOrder] = useState<ReplyOrder>("top");
  const [toast, setToast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [deleting, setDeleting] = useState(false);
  const seq = useRef(0);

  const fetchPost = useCallback(async () => {
    const mine = ++seq.current;
    const r = await api<PostWithReplies>(`/api/posts/${postId}`);
    if (mine !== seq.current) return;
    if (r.ok) setLoad({ status: "ready", post: r.data });
    else if (r.status === 404) setLoad({ status: "removed" });
    else if (r.status === 403) setLoad({ status: "no-access" });
    else setLoad((l) => (l.status === "ready" ? l : { status: "error" }));
    return r.ok;
  }, [postId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on open
    void fetchPost();
  }, [fetchPost]);

  if (load.status === "no-access") return <NoAccess reason="department" />;
  if (load.status === "removed")
    return (
      <div className="kc-page">
        <section className="kc-card kc-wall-state">
          <span className="kc-wall-state-icon">
            <Icon name="walls" size={40} />
          </span>
          <h1 className="kc-state-title">This post was removed</h1>
          <p>The author deleted it, or the admin removed it.</p>
          <Link href="/walls" className="kc-btn">
            Back to the wall
          </Link>
        </section>
      </div>
    );
  if (load.status === "error")
    return (
      <div className="kc-page">
        <Notice tone="error" title="We couldn't load this post.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void fetchPost()}>
            Try again
          </button>
        </Notice>
      </div>
    );
  if (load.status === "loading") return <DetailSkeleton />;

  const post = load.post;
  const wallLink = wallHref(post.wall);

  const report = async (targetType: "post" | "reply", targetId: string) => {
    const r = await api("/api/reports", { method: "POST", json: { targetType, targetId } });
    if (r.ok || r.error.code === "ALREADY_REPORTED") {
      setToast(REPORTED);
      setLoad((l) => (l.status === "ready" ? { status: "ready", post: markReported(l.post, targetType, targetId) } : l));
    } else setToast(r.error.message);
  };

  const actions: ReplyActions = {
    readOnly,
    canAccept: !readOnly && post.isOwn && post.isQuestion,
    onError: setToast,
    reply: async (parentId, body) => {
      const json = parentId ? { body, parentReplyId: parentId } : { body };
      const r = await api(`/api/posts/${post.id}/replies`, { method: "POST", json });
      if (!r.ok) return r.error.fields?.body ?? r.error.message;
      if (!(await fetchPost())) setToast("Reply posted. Reload the page to see it.");
      return null;
    },
    edit: async (reply, body) => {
      const r = await api(`/api/replies/${reply.id}`, { method: "PATCH", json: { body } });
      if (!r.ok) return r.error.fields?.body ?? r.error.message;
      if (!(await fetchPost())) setToast("Reply saved. Reload the page to see it.");
      return null;
    },
    accept: async (reply) => {
      const r = await api(`/api/posts/${post.id}/accepted-reply`, { method: "PUT", json: { replyId: reply.id } });
      if (!r.ok) return setToast(r.error.message);
      await fetchPost();
      setToast(`Accepted. ${reply.author.name} gets 10 points.`);
    },
    changeAccepted: () => {
      const next = document.querySelector<HTMLButtonElement>(".kc-reply .kc-accept-btn");
      if (next) next.focus();
      else setToast("Another reply needs to come in before you can change the accepted answer.");
    },
    remove: (reply) => setConfirm({ kind: "reply", reply }),
    report: (reply) => void report("reply", reply.id),
  };

  const postMenu: MenuItem[] = post.isOwn
    ? [
        { label: "Edit post", icon: "edit", onSelect: () => router.push(`/posts/${post.id}/edit`) },
        post.acceptedReplyId
          ? { label: "Delete", icon: "x", disabled: true, reason: "Has accepted answer" }
          : { label: "Delete", icon: "x", danger: true, onSelect: () => setConfirm({ kind: "post" }) },
      ]
    : post.reportedByViewer
      ? [{ label: "Reported", icon: "flag", disabled: true }]
      : [{ label: "Report", icon: "flag", onSelect: () => void report("post", post.id) }];

  const doDelete = async () => {
    if (!confirm) return;
    setDeleting(true);
    const path = confirm.kind === "post" ? `/api/posts/${post.id}` : `/api/replies/${confirm.reply.id}`;
    const r = await api(path, { method: "DELETE" });
    setDeleting(false);
    if (!r.ok) {
      setConfirm(null);
      return setToast(r.error.message);
    }
    if (confirm.kind === "post") return router.push(wallLink);
    setConfirm(null);
    setToast("Reply deleted.");
    void fetchPost();
  };

  const replies = sortReplies(post.replies, order);
  return (
    <div className="kc-page kc-post-page">
      <Link href={wallLink} className="kc-back-link">
        <Icon name="back" size={18} />
        {wallBackLabel(post.wall)}
      </Link>

      <article className="kc-card kc-post-detail" aria-labelledby="kc-post-title">
        <VoteButton type="post" id={post.id} voted={post.viewerVoted} count={post.voteCount} own={post.isOwn} canVote={!readOnly} onError={setToast} />
        <div>
          <div className="kc-post-detail-top">
            <PostLabels isQuestion={post.isQuestion} answered={post.answered} />
            {!readOnly && <Menu label="Post options" items={postMenu} />}
          </div>
          <h1 id="kc-post-title">{post.title}</h1>
          <p className="kc-post-body">{post.body}</p>
          <div className="kc-post-meta">
            <AuthorLine author={post.author} createdAt={post.createdAt} withDepartment />
            {post.tags.length > 0 && (
              <span className="kc-post-extra">
                {post.tags.map((t) => (
                  <span key={t} className="kc-post-tag">
                    {t}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
      </article>

      <div className="kc-replies-head">
        <h2>{post.replyCount === 1 ? "1 reply" : `${post.replyCount} replies`}</h2>
        {post.replies.length > 1 && <SegmentedSwitch label="Sort replies" options={ORDERS} value={order} onChange={setOrder} />}
      </div>
      {replies.length === 0 ? (
        <p className="kc-card kc-reply-empty">No replies yet. Share what you know.</p>
      ) : (
        <ul className="kc-replies">
          {replies.map((r) => (
            <li key={r.id}>
              <ReplyItem reply={r} actions={actions} />
            </li>
          ))}
        </ul>
      )}

      {!readOnly && (
        <section className="kc-card kc-composer-card">
          <ReplyComposer label="Your reply" onSubmit={(body) => actions.reply(null, body)} />
        </section>
      )}
      <p className="kc-points-note">Points: an accepted answer gives its author 10 points, and each upvote 2.</p>

      <Dialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "reply" ? "Delete this reply?" : "Delete this post?"}
        actions={
          <>
            <button type="button" className="kc-btn" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button type="button" className="kc-btn kc-btn-danger" onClick={() => void doDelete()} disabled={deleting}>
              {deleting ? "Deleting…" : confirm?.kind === "reply" ? "Delete reply" : "Delete post"}
            </button>
          </>
        }
      >
        <p>
          {confirm?.kind === "reply"
            ? "Its replies go with it, and the points it earned are taken back."
            : "Its replies go with it, and the points they earned are taken back. This can't be undone."}
        </p>
      </Dialog>
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}

/** The viewer's report shows at once (S08 "Reported"); the next load confirms it. */
function markReported(post: PostWithReplies, type: "post" | "reply", id: string): PostWithReplies {
  if (type === "post") return { ...post, reportedByViewer: true };
  const mark = (r: Reply): Reply => ({ ...r, reportedByViewer: r.reportedByViewer || r.id === id, children: r.children.map(mark) });
  return { ...post, replies: post.replies.map(mark) };
}

function DetailSkeleton() {
  return (
    <div className="kc-page" aria-busy="true" aria-label="Loading post">
      <span className="kc-skel" style={{ display: "block", width: 200, height: 20, marginBottom: 16 }} />
      <div className="kc-card kc-post-skel">
        <span className="kc-skel" style={{ width: 48, height: 44 }} />
        <div>
          <span className="kc-skel" style={{ width: "70%", height: 28 }} />
          <span className="kc-skel" style={{ width: "95%" }} />
          <span className="kc-skel" style={{ width: "85%" }} />
          <span className="kc-skel" style={{ width: "40%", marginTop: 8 }} />
        </div>
      </div>
    </div>
  );
}
