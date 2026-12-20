import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostForm } from "@/features/walls/ui/PostForm";
import { UUID } from "@/features/walls/ui/format";

// S09 edit variant (T-06, Q-06e): "Edit post", wall locked, "Save changes". Author only (the API checks).
export const metadata: Metadata = { title: "Edit post · KU Connect" };

type Props = { params: Promise<{ id: string }> };

async function FromParams({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <PostForm key={id} mode="edit" postId={id} />;
}

export default function EditPostPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="kc-page" aria-busy="true" />}>
      <FromParams params={params} />
    </Suspense>
  );
}
