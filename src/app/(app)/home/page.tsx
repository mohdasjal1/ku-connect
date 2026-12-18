import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-13 builds this screen (T-04 keeps every tab working, AC25).
export const metadata: Metadata = { title: "Home · KU Connect" };

export default function HomePage() {
  return <Placeholder title="Home" icon="home" task="T-13" />;
}