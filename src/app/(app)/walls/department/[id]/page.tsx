import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WallsScreen } from "@/features/walls/ui/WallsScreen";
import { UUID } from "@/features/walls/ui/format";

// S10 Walls · a department wall (T-06). Another department's id shows S25 in place (AC4, BR-009).
// The id is runtime data (Cache Components), so it is read inside Suspense, like /messages/[id].
export const metadata: Metadata = { title: "Walls · KU Connect" };

type Props = { params: Promise<{ id: string }> };

async function FromParams({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <WallsScreen key={id} departmentId={id} />;
}

export default function DepartmentWallPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="kc-page" aria-busy="true" />}>
      <FromParams params={params} />
    </Suspense>
  );
}
