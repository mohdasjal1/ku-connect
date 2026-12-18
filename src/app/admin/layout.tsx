import type { ReactNode } from "react";
import { AdminGate } from "@/components/shell/AdminGate";
import { SessionProvider } from "@/features/shell/session";

// Admin pages (T-04 layout; screens in T-15…T-17). The proxy sends visitors to /login; a signed-in
// student sees S25 inside the student shell. Every admin API route checks the role again (requireAdmin).
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AdminGate>{children}</AdminGate>
    </SessionProvider>
  );
}
