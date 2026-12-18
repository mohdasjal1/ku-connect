// Messaging API shapes (API_CONTRACTS §4, confirmed in T-08). Shared by the server and the browser.

export type ConversationStatus = "REQUESTED" | "ACCEPTED" | "DECLINED";

export type PublicUserView = {
  id: string | null;
  name: string;
  department: { id: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
};

export type MessageView = { id: string; conversationId: string; senderId: string; body: string; sentAt: string };

export type ConversationView = {
  id: string;
  /** As this viewer may see it: a declined requester still sees REQUESTED (BR-006). */
  status: ConversationStatus;
  /** true when the viewer sent the request (S12 "My request pending" vs the incoming request banner). */
  iAmRequester: boolean;
  other: PublicUserView;
  lastMessage: MessageView | null;
  /** Last activity: newest message, or the last status change. */
  updatedAt: string;
  /** When the request was accepted (S12 "Request accepted · Sunday"); null until then. */
  acceptedAt: string | null;
};

export type ChatView = ConversationView & { blockedByMe: boolean; closed: boolean };

export type InboxResponse = { items: ConversationView[]; nextCursor: string | null; requestCount: number };
export type ChatResponse = { conversation: ChatView; messages: MessageView[]; nextBefore: string | null };
