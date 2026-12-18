import type { Metadata } from "next";
import { AppShell } from "@/components/shell/AppShell";
import { NotFoundState } from "@/components/shell/ErrorStates";
import { SessionProvider } from "@/features/shell/session";

// S23 404 for any unknown URL: inside the app shell for signed-in users, public header for visitors.
export const metadata: Metadata = { title: "Page not found · KU Connect" };

export default function NotFound() {
  return (
    <SessionProvider>
      <AppShell>
        <NotFoundState />
      </AppShell>
    </SessionProvider>
  );
}
