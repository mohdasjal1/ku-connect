import type { Metadata } from "next";
import { BatchWallPlaceholder } from "@/features/people/ui/BatchWallPlaceholder";

// S06 batch wall: PLACEHOLDER until T-06. The batch header and the Batchmates tab (T-07) are real.
export const metadata: Metadata = { title: "My batch · KU Connect" };

export default function BatchPage() {
  return <BatchWallPlaceholder />;
}