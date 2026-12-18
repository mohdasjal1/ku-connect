import type { MessageView } from "../types";

// Chat thread state (S12): server messages, optimistic "sending" bubbles keyed by clientId, failed
// bubbles with retry, and Realtime inserts. Pure functions so every case is unit-tested.

export type ThreadMessage = MessageView & { state: "sent" | "sending" | "failed" };

const byTime = (a: ThreadMessage, b: ThreadMessage) => a.sentAt.localeCompare(b.sentAt);

/** Add server messages (initial load, older page, resync), skipping ids already present. */
export function mergeServer(list: ThreadMessage[], incoming: MessageView[]): ThreadMessage[] {
  const have = new Set(list.map((m) => m.id));
  const added = incoming.filter((m) => !have.has(m.id)).map((m) => ({ ...m, state: "sent" as const }));
  return added.length ? [...list, ...added].sort(byTime) : list;
}

export function addOptimistic(
  list: ThreadMessage[],
  m: { clientId: string; senderId: string; body: string; conversationId: string; now: Date },
): ThreadMessage[] {
  return [...list, { id: m.clientId, conversationId: m.conversationId, senderId: m.senderId, body: m.body, sentAt: m.now.toISOString(), state: "sending" }];
}

/** The POST reply: swap the optimistic bubble for the stored message (or drop it if Realtime got there first). */
export function confirmSent(list: ThreadMessage[], clientId: string, saved: MessageView): ThreadMessage[] {
  const without = list.filter((m) => m.id !== clientId);
  return without.some((m) => m.id === saved.id) ? without : mergeServer(without, [saved]);
}

export function markFailed(list: ThreadMessage[], clientId: string): ThreadMessage[] {
  return list.map((m) => (m.id === clientId ? { ...m, state: "failed" as const } : m));
}

export function retrying(list: ThreadMessage[], clientId: string): ThreadMessage[] {
  return list.map((m) => (m.id === clientId ? { ...m, state: "sending" as const } : m));
}

/** A Realtime INSERT. My own message may arrive before the POST reply: it replaces the oldest matching optimistic copy. */
export function receive(list: ThreadMessage[], incoming: MessageView, meId: string): ThreadMessage[] {
  if (list.some((m) => m.id === incoming.id)) return list;
  if (incoming.senderId === meId) {
    const pending = list.find((m) => m.state === "sending" && m.body === incoming.body);
    if (pending) return mergeServer(list.filter((m) => m !== pending), [incoming]);
  }
  return mergeServer(list, [incoming]);
}
