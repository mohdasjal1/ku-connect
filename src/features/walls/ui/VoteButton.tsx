"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/Icon";
import { useVote } from "./useVote";

// Upvote (PostCard vote column on S06/S08/S10; the "↑ 12" pill on S08 replies). One toggle per person
// (AC7). Own content and the read-only admin see the count only, never a button (BR-010, Q-03, D-219).

export function VoteButton({
  type,
  id,
  voted,
  count,
  own,
  canVote,
  onError,
  variant = "column",
}: {
  type: "post" | "reply";
  id: string;
  voted: boolean;
  count: number;
  own: boolean;
  canVote: boolean;
  onError: (message: string) => void;
  variant?: "column" | "pill";
}) {
  const vote = useVote({ type, id, voted, count }, onError);
  const descId = useId();
  const label = vote.count === 1 ? "1 upvote" : `${vote.count} upvotes`;
  const interactive = canVote && !own;

  if (variant === "pill") {
    return interactive ? (
      <>
        <button type="button" className="kc-vote-pill" aria-pressed={vote.voted} aria-label="Upvote" aria-describedby={descId} onClick={() => void vote.toggle()}>
          <Icon name="up" size={18} />
          <span aria-hidden="true">{vote.count}</span>
        </button>
        <span id={descId} className="kc-sr-only">
          {label}
        </span>
      </>
    ) : (
      <span className="kc-vote-pill kc-vote-pill-own" title={label}>
        <Icon name="up" size={18} />
        <span aria-hidden="true">{vote.count}</span>
        <span className="kc-sr-only">{label}</span>
      </span>
    );
  }

  return (
    <div className={interactive ? "kc-votebox" : "kc-votebox kc-votebox-own"}>
      {interactive ? (
        <button type="button" className="kc-vote-btn" aria-pressed={vote.voted} aria-label="Upvote" aria-describedby={descId} onClick={() => void vote.toggle()}>
          <Icon name="up" size={20} />
        </button>
      ) : null}
      <span className="kc-vote-count" aria-hidden="true">
        {vote.count}
      </span>
      <span id={descId} className="kc-sr-only">
        {label}
      </span>
    </div>
  );
}
