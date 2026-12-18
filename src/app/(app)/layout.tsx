import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { SessionProvider } from "@/features/shell/session";

// Signed-in app pages (T-04). src/proxy.ts sends visitors to /login for protected paths; /trip and
// /guide stay open to visitors, who get the public header instead of the app shell (Q-06c default).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
