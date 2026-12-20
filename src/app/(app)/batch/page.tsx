import type { Metadata } from "next";
import { BatchWall } from "@/features/walls/ui/BatchWall";

// S06 My batch · Wall (T-06). The Batchmates tab is /batch/members (T-07).
export const metadata: Metadata = { title: "My batch · KU Connect" };

export default function BatchPage() {
  return <BatchWall />;
}
