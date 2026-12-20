"use client";

import Link from "next/link";
import { useState } from "react";
import { StateBlock } from "@/components/shell/StateBlock";
import { Icon } from "@/components/ui/Icon";
import { BatchHeader } from "@/features/people/ui/BatchHeader";
import type { BatchInfo } from "@/features/people/types";
import { useSession } from "@/features/shell/session";
import type { WallListResponse } from "../types";
import { WallFeed } from "./WallFeed";

// S06 My batch · Wall (FR-008, FR-009, AC5, AC7, AC9). The header comes from the wall response itself
// (name, program, member count), so the page needs one request.

const NEW_POST = "/posts/new?wall=batch";

/** "BSCS 2027" wall + its department and program → the S06/S07 header. */
export function batchInfoFromWall(wall: WallListResponse["wall"]): BatchInfo | null {
  const m = /^(.*)\s(\d{4})$/.exec(wall.name);
  if (!m || !wall.id || !wall.department) return null;
  return {
    id: wall.id,
    label: wall.name,
    code: m[1],
    intakeYear: Number(m[2]),
    programName: wall.program?.name ?? "",
    departmentName: wall.department.name,
    departmentShortName: wall.department.shortName,
    memberCount: wall.memberCount ?? 0,
  };
}

export function NewPostLink({ href }: { href: string }) {
  return (
    <>
      <Link href={href} className="kc-btn kc-btn-primary kc-new-post-btn">
        <Icon name="plus" size={20} />
        New post
      </Link>
      <Link href={href} className="kc-btn kc-btn-primary kc-fab">
        <Icon name="plus" size={22} />
        New post
      </Link>
    </>
  );
}

export function BatchWall() {
  const { session } = useSession();
  const [batch, setBatch] = useState<BatchInfo | null>(null);
  const me = session.me;

  if (session.status === "signed-in" && !me?.batch) {
    // The admin has no batch (Q-17).
    return (
      <StateBlock
        icon="batch"
        title="No batch wall"
        line="The admin account doesn't belong to a batch. Read the General and department walls instead."
        actions={
          <Link href="/walls" className="kc-btn kc-btn-primary">
            Open walls
          </Link>
        }
      />
    );
  }

  const endpoint = me?.batch ? `/api/walls/batch/${me.batch.id}/posts` : null;
  return (
    <div className="kc-page kc-page-batch">
      <BatchHeader batch={batch} tab="wall" action={endpoint ? <NewPostLink href={NEW_POST} /> : null} />
      <WallFeed
        endpoint={endpoint}
        newPostHref={NEW_POST}
        askLabel="Ask your batch"
        withDepartment={false}
        canVote
        onWall={(w) => setBatch(batchInfoFromWall(w))}
        empty={
          <section className="kc-card kc-wall-state">
            <span className="kc-day-zero">Day zero</span>
            <h2>Who&apos;s joining? Say hi.</h2>
            <p>Nobody has posted on this wall yet. Tell your batch your name, your area and what you&apos;re nervous about.</p>
            <Link href={NEW_POST} className="kc-btn kc-btn-primary">
              Write the first post
            </Link>
          </section>
        }
      />
    </div>
  );
}
