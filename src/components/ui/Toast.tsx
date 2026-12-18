"use client";

import { useEffect } from "react";
import { Icon } from "./Icon";

// Toast (design-system Toast, T-01; added in T-07 for S13 "Request sent to Ahmed"). One short
// confirmation, announced politely, gone after a few seconds. The page owns the message state.
export function Toast({ message, onDone, ms = 4000 }: { message: string | null; onDone: () => void; ms?: number }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [message, onDone, ms]);

  return (
    <div className="kc-toast-region" role="status" aria-live="polite">
      {message && (
        <div className="kc-toast">
          <Icon name="check" size={20} />
          {message}
        </div>
      )}
    </div>
  );
}
