import type { Metadata } from "next";
import { Suspense } from "react";
import type { WallScope } from "@/features/walls/types";
import { PostForm } from "@/features/walls/ui/PostForm";

// S09 New post (T-06). `?wall=batch|department|general` presets "Post on" (S06/S10 "New post").
// searchParams is runtime data (Cache Components), so it is read inside Suspense.
export const metadata: Metadata = { title: "New post · KU Connect" };

type Props = { searchParams: Promise<{ wall?: string | string[] }> };

const WALLS: readonly WallScope[] = ["batch", "department", "general"];

async function FromParams({ searchParams }: Props) {
  const { wall } = await searchParams;
  const initial = WALLS.find((w) => w === wall) ?? null;
  return <PostForm mode="new" initialWall={initial} />;
}

export default function NewPostPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="kc-page" aria-busy="true" />}>
      <FromParams searchParams={searchParams} />
    </Suspense>
  );
}
