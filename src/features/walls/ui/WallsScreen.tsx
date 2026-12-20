"use client";

import Link from "next/link";
import { useState } from "react";
import { NoAccess } from "@/components/shell/NoAccess";
import { plainDepartment } from "@/features/people/ui/BatchHeader";
import { useSession } from "@/features/shell/session";
import { NewPostLink } from "./BatchWall";
import { useDepartmentName } from "./useDepartmentName";
import { WallFeed } from "./WallFeed";

// S10 Walls: General (/walls) and a department wall (/walls/department/{id}) (FR-019, FR-024, AC4, AC9).
// Another department's id answers 403 → S25 in place, with nothing of that wall shown (BR-009).
// The admin reads walls without New post or votes (D-219, Q-06d); the department picker is deferred.

export function WallsScreen({ departmentId }: { departmentId: string | null }) {
  const { session } = useSession();
  const me = session.me;
  const isAdmin = me?.role === "ADMIN";
  const ownDepartment = me?.department?.id ?? null;
  const myDepartmentName = useDepartmentName(ownDepartment);
  const [wallName, setWallName] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  if (blocked) return <NoAccess reason="department" />;

  const general = departmentId === null;
  const deptName = general ? null : (wallName ?? (departmentId === ownDepartment ? myDepartmentName : null));
  const endpoint = general ? "/api/walls/general/posts" : `/api/walls/department/${departmentId}/posts`;
  const wallKey = general ? "general" : "department";
  // A student posts only on their own walls; the admin never posts.
  const canPost = !isAdmin && session.status === "signed-in" && (general || departmentId === ownDepartment);
  const newPostHref = canPost ? `/posts/new?wall=${wallKey}` : null;

  return (
    <div className="kc-page kc-page-walls">
      <header className="kc-wall-head">
        <div>
          <h1 className="kc-page-h1">Walls</h1>
          <p className="kc-wall-scope">
            {general ? "Open to every KU student." : deptName ? `Only ${deptName} students can see this wall.` : " "}
          </p>
        </div>
        {newPostHref && <NewPostLink href={newPostHref} />}
      </header>
      <nav className="kc-inbox-tabs kc-wall-tabs" aria-label="Walls">
        <Link href="/walls" className="kc-inbox-tab" {...(general ? { "aria-current": "page" as const } : {})}>
          General
        </Link>
        {ownDepartment && myDepartmentName && (
          <Link
            href={`/walls/department/${ownDepartment}`}
            className="kc-inbox-tab"
            {...(departmentId === ownDepartment ? { "aria-current": "page" as const } : {})}
          >
            {myDepartmentName}
          </Link>
        )}
        {!general && departmentId !== ownDepartment && deptName && (
          <Link href={`/walls/department/${departmentId}`} className="kc-inbox-tab" aria-current="page">
            {deptName}
          </Link>
        )}
      </nav>
      <WallFeed
        key={endpoint}
        endpoint={session.status === "loading" ? null : endpoint}
        newPostHref={newPostHref}
        askLabel={general ? "Ask on the general wall" : `Ask on the ${deptName ?? "department"} wall`}
        withDepartment
        canVote={!isAdmin}
        onNoAccess={() => setBlocked(true)}
        onWall={(w) => setWallName(w.department ? plainDepartment(w.department.name) : null)}
        empty={
          <section className="kc-card kc-wall-state">
            <h2>No posts yet</h2>
            <p>{general ? "Ask the first question. Every KU student can see it." : "Ask the first question for your department."}</p>
            {newPostHref && (
              <Link href={newPostHref} className="kc-btn kc-btn-primary">
                Write the first post
              </Link>
            )}
          </section>
        }
      />
    </div>
  );
}
