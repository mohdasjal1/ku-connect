import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-06, T-07 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "My batch · KU Connect" };

export default function MybatchPage() {
  return <Placeholder title="My batch" icon="batch" task="T-06, T-07" />;
}