import type { Metadata } from "next";
import { Discover } from "@/features/people/ui/Discover";

// S13 Discover (T-07).
export const metadata: Metadata = { title: "Discover · KU Connect" };

export default function DiscoverPage() {
  return <Discover />;
}