import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Chat } from "@/features/messaging/ui/Chat";

// S12 Chat. The id is runtime data (Cache Components), so it is read inside Suspense. A malformed id
// is a 404; an id that isn't the viewer's conversation shows "This chat isn't available" (API 404).
type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ChatFromParams({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <Chat key={id} conversationId={id} />;
}

export default function ChatPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="kc-chat" aria-busy="true" />}>
      <ChatFromParams params={params} />
    </Suspense>
  );
}
