import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-12 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "Trip · KU Connect" };

export default function TripPage() {
  return <Placeholder title="Trip planner" icon="trip" task="T-12" />;
}