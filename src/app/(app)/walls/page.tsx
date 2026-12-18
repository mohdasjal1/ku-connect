import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-06 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "Walls · KU Connect" };

export default function WallsPage() {
  return <Placeholder title="Walls" icon="walls" task="T-06" />;
}