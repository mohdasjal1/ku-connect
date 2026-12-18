import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-07 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "Discover students · KU Connect" };

export default function DiscoverstudentsPage() {
  return <Placeholder title="Discover students" icon="search" task="T-07" />;
}