import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-17 builds this admin screen.
export const metadata: Metadata = { title: "Guide pages · Admin · KU Connect" };

export default function AdminGuidepagesPage() {
  return <Placeholder title="Guide pages" icon="book" task="T-17" />;
}