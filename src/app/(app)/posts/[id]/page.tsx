import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostDetail } from "@/features/walls/ui/PostDetail";
import { UUID } from "@/features/walls/ui/format";

// S08 Post detail (T-06). The id is runtime data (Cache Components), so it is read inside Suspense.
// A malformed id is a 404; a removed post shows "This post was removed" (API 404).
export const metadata: Metadata = { title: "Post · KU Connect" };

type Props = { params: Promise<{ id: string }> };

async function FromParams({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <PostDetail key={id} postId={id} />;
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="kc-page" aria-busy="true" />}>
      <FromParams params={params} />
    </Suspense>
  );
}
