"use client";

import { ServerErrorState } from "@/components/shell/ErrorStates";

// S23 server error inside the app shell (the shell is the layout above this boundary, so it stays).
// retry() re-fetches and re-renders the failed segment (Next 16.3+).
export default function AppError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ServerErrorState onRetry={retry} />;
}
