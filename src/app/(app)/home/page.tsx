import type { Metadata } from "next";
import { Home } from "@/features/home/ui/Home";

// S05 Home (T-13). Every card reads a real API.
export const metadata: Metadata = { title: "Home · KU Connect" };

export default function HomePage() {
  return <Home />;
}
