import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-17 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "First things first · KU Connect" };

export default function FirstthingsfirstPage() {
  return <Placeholder title="First things first" icon="book" task="T-17" />;
}