"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import type { PostSummary, WallAuthor } from "../types";
import { authorSub, highlightParts, postTime } from "./format";
import { VoteButton } from "./VoteButton";

// PostCard (design-system component; T-06). Feed row on S06 and S10: votes on the left; labels,
// title (the link to S08), body clamped to 4 lines, author line with points, tags, reply count.

export function Highlighted({ text, q }: { text: string; q?: string }) {
  if (!q) return <>{text}</>;
  return (
    <>
      {highlightParts(text, q).map((p, i) =>
        p.hit ? (
          <mark key={i} className="kc-hit">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function PostLabels({ isQuestion, answered }: { isQuestion: boolean; answered: boolean }) {
  if (!isQuestion) return null;
  return (
    <div className="kc-post-labels">
      <span className="kc-post-label kc-post-label-q">Question</span>
      {answered && (
        <span className="kc-post-label kc-post-label-a">
          <Icon name="check" size={14} strokeWidth={2.5} />
          Answered
        </span>
      )}
    </div>
  );
}

/** "AS Ayesha Siddiqui [18 pts] BSCS 2027 · 2h" (points shown next to names on walls only, BR-009). */
export function AuthorLine({ author, createdAt, withDepartment }: { author: WallAuthor; createdAt: string; withDepartment: boolean }) {
  const sub = authorSub(author, withDepartment);
  return (
    <span className="kc-post-author">
      <span className="kc-initials" aria-hidden="true">
        {initials(author.name)}
      </span>
      <b>{author.name}</b>
      {author.id !== null && <span className="kc-pts">{author.points} pts</span>}
      <span className="kc-meta">
        {sub ? `${sub} · ` : ""}
        <time dateTime={createdAt}>{postTime(createdAt)}</time>
      </span>
    </span>
  );
}

export function PostCard({
  post,
  q,
  canVote,
  withDepartment,
  onError,
}: {
  post: PostSummary;
  q?: string;
  canVote: boolean;
  /** Department in the author line: yes on General/department walls, no on the batch wall (S06). */
  withDepartment: boolean;
  onError: (message: string) => void;
}) {
  return (
    <article className="kc-card kc-postcard">
      <VoteButton type="post" id={post.id} voted={post.viewerVoted} count={post.voteCount} own={post.isOwn} canVote={canVote} onError={onError} />
      <div>
        <PostLabels isQuestion={post.isQuestion} answered={post.answered} />
        <h3 className="kc-post-title">
          <Link href={`/posts/${post.id}`} className="kc-postcard-link">
            <Highlighted text={post.title} q={q} />
          </Link>
        </h3>
        <p className="kc-post-body">{post.bodyPreview}</p>
        <div className="kc-post-meta">
          <AuthorLine author={post.author} createdAt={post.createdAt} withDepartment={withDepartment} />
          <span className="kc-post-extra">
            {post.tags.map((t) => (
              <span key={t} className="kc-post-tag">
                <Highlighted text={t} q={q} />
              </span>
            ))}
            <span className="kc-post-replies" aria-label={post.replyCount === 1 ? "1 reply" : `${post.replyCount} replies`} role="img">
              <Icon name="walls" size={18} />
              <span aria-hidden="true">{post.replyCount}</span>
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
