"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { MessageView } from "../types";
import { parseDbTime } from "./format";

// Live delivery for an open chat (AC12): the browser subscribes to INSERTs on `messages` for one
// conversation (API_CONTRACTS §4 Realtime; RLS lets only participants of accepted chats read them).
// Supabase starts streaming a moment after SUBSCRIBED (measured in T-08, D-212 item 10), so onReady
// fires after SETTLE_MS and the chat re-reads the newest page to cover that gap.

export const SETTLE_MS = 2500;

export type LiveHandlers = { onInsert: (m: MessageView) => void; onReady: () => void };
/** Starts a subscription and returns its cleanup. Injected into the chat so tests can replace it. */
export type Subscribe = (conversationId: string, handlers: LiveHandlers) => () => void;

type Row = { id: string; conversation_id: string; sender_id: string; body: string; sent_at: string };

export const supabaseSubscribe: Subscribe = (conversationId, handlers) => {
  let client: ReturnType<typeof createSupabaseBrowserClient>;
  try {
    client = createSupabaseBrowserClient();
  } catch {
    return () => {}; // no Supabase config (e.g. CI build): the chat still works by re-reading
  }
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let channel: ReturnType<typeof client.channel> | undefined;

  void client.auth.getSession().then(({ data }) => {
    if (closed) return;
    if (data.session) client.realtime.setAuth(data.session.access_token);
    channel = client
      .channel(`chat:${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const r = payload.new as Row;
          handlers.onInsert({ id: r.id, conversationId: r.conversation_id, senderId: r.sender_id, body: r.body, sentAt: parseDbTime(r.sent_at) });
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") timer = setTimeout(() => !closed && handlers.onReady(), SETTLE_MS);
      });
  });

  return () => {
    closed = true;
    clearTimeout(timer);
    if (channel) void client.removeChannel(channel);
  };
};
