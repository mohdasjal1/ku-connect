"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { hardNavigate } from "@/features/auth/ui/navigate";
import { api } from "@/lib/api-client";

/** POST /api/auth/logout, then a full page load to /login so the proxy sees the cleared cookie. */
export function LogOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      loading={busy}
      loadingLabel="Logging out…"
      onClick={async () => {
        setBusy(true);
        await api("/api/auth/logout", { method: "POST" });
        hardNavigate("/login");
      }}
    >
      Log out
    </Button>
  );
}
