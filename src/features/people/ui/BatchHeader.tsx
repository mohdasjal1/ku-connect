"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { BatchInfo } from "../types";

// S06/S07 batch header: "MY BATCH", "UBIT · BSCS" + year stamp, the program line, Wall | Batchmates tabs.
// T-06 adds "New post" (the action slot) and the wall itself.

/** "Computer Science (UBIT)" → "Computer Science" (the short name is already in the title). */
export const plainDepartment = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");

export function BatchHeader({ batch, tab, action }: { batch: BatchInfo | null; tab: "wall" | "members"; action?: ReactNode }) {
  const count = batch?.memberCount;
  return (
    <header className="kc-card kc-batch-head">
      <div className="kc-batch-head-row">
        <p className="kc-batch-kicker">My batch</p>
        {action}
      </div>
      {batch ? (
        <>
          <h1 className="kc-batch-title">
            {batch.departmentShortName} · {batch.code} <span className="kc-stamp">{batch.intakeYear}</span>
          </h1>
          <p className="kc-meta kc-batch-line">
            {plainDepartment(batch.departmentName)} · {batch.programName} · {count} {count === 1 ? "member" : "members"}
          </p>
        </>
      ) : (
        <h1 className="kc-batch-title">
          <span className="kc-skel" style={{ width: 220, height: 32, display: "inline-block" }} aria-hidden="true" />
          <span className="kc-sr-only">My batch</span>
        </h1>
      )}
      <nav className="kc-inbox-tabs kc-batch-tabs" aria-label="My batch">
        <Link href="/batch" className="kc-inbox-tab" {...(tab === "wall" ? { "aria-current": "page" as const } : {})}>
          Wall
        </Link>
        <Link href="/batch/members" className="kc-inbox-tab" {...(tab === "members" ? { "aria-current": "page" as const } : {})}>
          Batchmates{count !== undefined ? ` · ${count}` : ""}
        </Link>
      </nav>
    </header>
  );
}
