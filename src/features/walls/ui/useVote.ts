"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";

// Optimistic vote toggle (INTERACTION_GUIDELINES: "Votes: toggle instantly, roll back with a toast on
// error"). The server decides (PUT /api/votes → { voted, count }, 422 OWN_CONTENT); its answer wins.

export const VOTE_FAILED = "Your vote didn't count. Try again.";

export function useVote(target: { type: "post" | "reply"; id: string; voted: boolean; count: number }, onError: (message: string) => void) {
  const [state, setState] = useState({ voted: target.voted, count: target.count });
  const busy = useRef(false);

  // A reload (sort, search, refetch after a reply) brings fresh numbers: show them unless a vote is on its way.
  useEffect(() => {
    if (!busy.current) setState({ voted: target.voted, count: target.count });
  }, [target.voted, target.count]);

  const toggle = async () => {
    if (busy.current) return;
    busy.current = true;
    const before = state;
    setState({ voted: !before.voted, count: before.count + (before.voted ? -1 : 1) });
    const r = await api<{ voted: boolean; count: number }>("/api/votes", {
      method: "PUT",
      json: { targetType: target.type, targetId: target.id },
    });
    busy.current = false;
    if (r.ok) setState({ voted: r.data.voted, count: r.data.count });
    else {
      setState(before);
      onError(VOTE_FAILED);
    }
  };

  return { ...state, toggle };
}
