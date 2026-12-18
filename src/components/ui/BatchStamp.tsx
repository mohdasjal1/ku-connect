import type { ReactNode } from "react";

// BatchStamp (design-system signature, kc-stamp): yellow, tilted, display face. Only in the My batch
// header and the signup success screen.
export function BatchStamp({ children }: { children: ReactNode }) {
  return <span className="kc-stamp">{children}</span>;
}
