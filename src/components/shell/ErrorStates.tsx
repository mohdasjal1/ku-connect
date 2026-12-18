"use client";

import Link from "next/link";
import { useSession } from "@/features/shell/session";
import { StateBlock } from "./StateBlock";

// S23 error states. Copy from the approved screens. Visitors' "Go to Home" goes to the landing page.

function useHomeHref(): string {
  const { session } = useSession();
  if (session.status !== "signed-in") return "/";
  return session.me.role === "ADMIN" ? "/admin/users" : "/home";
}

export function NotFoundState() {
  const home = useHomeHref();
  return (
    <StateBlock
      code="404"
      tone="plain"
      icon="pin"
      title="This page took a wrong turn"
      line="Maybe it moved, or the link was mistyped. Like missing the point at NIPA, it happens to everyone once."
      actions={
        <>
          <Link href={home} className="kc-btn kc-btn-primary">
            Go to Home
          </Link>
          <Link href="/walls" className="kc-btn">
            Ask on the wall
          </Link>
        </>
      }
    />
  );
}

export function ServerErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <StateBlock
      code="500"
      tone="plain"
      icon="server"
      title="Something went wrong on our side"
      line="We couldn't load this page. Nothing you did caused it. Try again in a minute."
      actions={
        <button type="button" className="kc-btn kc-btn-primary" onClick={onRetry}>
          Try again
        </button>
      }
    />
  );
}
