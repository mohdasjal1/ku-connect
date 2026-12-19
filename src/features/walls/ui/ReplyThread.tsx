"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Reply } from "../types";
import { AuthorLine } from "./PostCard";
import { Menu, type MenuItem } from "./Menu";
import { ReplyComposer } from "./ReplyComposer";
import { replyParentId } from "./format";
import { VoteButton } from "./VoteButton";

// One reply on S08 with its nested level (BR-021, AC6): vote pill, Reply, Accept answer / Change
// accepted (asker on a question, others' top-level replies only, AC8, D-220), ⋯ Edit/Delete or Report.

export type ReplyActions = {
  readOnly: boolean;
  /** The viewer asked this question: may accept others' top-level replies. */
  canAccept: boolean;
  /** parentId null = a top-level reply. */
  reply: (parentId: string | null, body: string) => Promise<string | null>;
  edit: (reply: Reply, body: string) => Promise<string | null>;
  accept: (reply: Reply) => void;
  changeAccepted: () => void;
  remove: (reply: Reply) => void;
  report: (reply: Reply) => void;
  onError: (message: string) => void;
};

export function ReplyItem({ reply, actions, nested = false }: { reply: Reply; actions: ReplyActions; nested?: boolean }) {
  const [mode, setMode] = useState<"none" | "reply" | "edit">("none");
  const { readOnly } = actions;
  const acceptable = actions.canAccept && !reply.isOwn && reply.parentReplyId === null;

  const menu: MenuItem[] = reply.isOwn
    ? [
        { label: "Edit reply", icon: "edit", onSelect: () => setMode("edit") },
        { label: "Delete", icon: "x", danger: true, onSelect: () => actions.remove(reply) },
      ]
    : reply.reportedByViewer
      ? [{ label: "Reported", icon: "flag", disabled: true }]
      : [{ label: "Report", icon: "flag", onSelect: () => actions.report(reply) }];

  return (
    <article className={nested ? "kc-reply-child" : `kc-card kc-reply${reply.isAccepted ? " kc-accepted" : ""}`} aria-label={`Reply by ${reply.author.name}`}>
      <AuthorLine author={reply.author} createdAt={reply.createdAt} withDepartment={!nested} />
      {reply.isAccepted && (
        <p className="kc-accepted-badge">
          <Icon name="check" size={14} strokeWidth={2.5} />
          Accepted answer
        </p>
      )}
      {mode === "edit" ? (
        <ReplyComposer
          label="Edit your reply"
          labelHidden
          submitLabel="Save"
          initial={reply.body}
          autoFocus
          onCancel={() => setMode("none")}
          onSubmit={async (body) => {
            const problem = await actions.edit(reply, body);
            if (!problem) setMode("none");
            return problem;
          }}
        />
      ) : (
        <p className="kc-reply-body">{reply.body}</p>
      )}
      <div className="kc-reply-actions">
        <VoteButton type="reply" id={reply.id} voted={reply.viewerVoted} count={reply.voteCount} own={reply.isOwn} canVote={!readOnly} onError={actions.onError} variant="pill" />
        {!readOnly && (
          <button type="button" className="kc-btn kc-btn-ghost kc-btn-sm" onClick={() => setMode(mode === "reply" ? "none" : "reply")} aria-expanded={mode === "reply"}>
            <Icon name="reply" size={18} />
            Reply
          </button>
        )}
        {acceptable &&
          (reply.isAccepted ? (
            <button type="button" className="kc-btn kc-btn-ghost kc-btn-sm kc-btn-muted" onClick={actions.changeAccepted}>
              Change accepted
            </button>
          ) : (
            <button type="button" className="kc-btn kc-btn-sm kc-accept-btn" onClick={() => actions.accept(reply)}>
              <Icon name="check" size={18} />
              Accept answer
            </button>
          ))}
        {!readOnly && <Menu label={`Options for the reply by ${reply.author.name}`} items={menu} />}
      </div>
      {mode === "reply" && (
        <ReplyComposer
          label={`Reply to ${reply.author.name}`}
          labelHidden
          submitName={`Post reply to ${reply.author.name}`}
          autoFocus
          onCancel={() => setMode("none")}
          onSubmit={async (body) => {
            const problem = await actions.reply(replyParentId(reply), body);
            if (!problem) setMode("none");
            return problem;
          }}
        />
      )}
      {reply.children.length > 0 && (
        <ul className="kc-reply-children">
          {reply.children.map((c) => (
            <li key={c.id}>
              <ReplyItem reply={c} actions={actions} nested />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
