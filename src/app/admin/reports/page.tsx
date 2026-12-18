import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-16 builds this admin screen.
export const metadata: Metadata = { title: "Reports · Admin · KU Connect" };

export default function AdminReportsPage() {
  return <Placeholder title="Reports" icon="alert" task="T-16" />;
}