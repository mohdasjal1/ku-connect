import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MessagesSplit } from "@/features/messaging/ui/MessagesSplit";

// S11 Messages + S12 Chat (T-09). Data comes from the T-08 API in the browser (Hybrid C).
export const metadata: Metadata = { title: "Messages · KU Connect" };

export default function MessagesLayout({ children }: { children: ReactNode }) {
  return <MessagesSplit>{children}</MessagesSplit>;
}
