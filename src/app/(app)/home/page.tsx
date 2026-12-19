import type { Metadata } from "next";
import { Home } from "@/features/home/ui/Home";

// S05 Home (T-13). Batch posts, department posts and the saved trip are MOCK until T-05 and T-11
// (see src/features/home/api.ts).
export const metadata: Metadata = { title: "Home · KU Connect" };

export default function HomePage() {
  return <Home />;
}
