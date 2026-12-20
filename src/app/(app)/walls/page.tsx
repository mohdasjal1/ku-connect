import type { Metadata } from "next";
import { WallsScreen } from "@/features/walls/ui/WallsScreen";

// S10 Walls · General (T-06).
export const metadata: Metadata = { title: "Walls · KU Connect" };

export default function WallsPage() {
  return <WallsScreen departmentId={null} />;
}
