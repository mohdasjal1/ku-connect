"use client";

import { ServerErrorState } from "@/components/shell/ErrorStates";
import { PublicShell } from "@/components/ui/PublicShell";
import { SessionProvider } from "@/features/shell/session";

// S23 server error for public pages (landing, log in, sign up…).
export default function RootError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <SessionProvider initial={{ status: "visitor", me: null }}>
      <PublicShell>
        <ServerErrorState onRetry={retry} />
      </PublicShell>
    </SessionProvider>
  );
}
