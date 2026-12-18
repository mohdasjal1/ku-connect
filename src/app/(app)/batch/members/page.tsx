import type { Metadata } from "next";
import { Batchmates } from "@/features/people/ui/Batchmates";

// S07 My batch · Batchmates (T-07).
export const metadata: Metadata = { title: "Batchmates · KU Connect" };

export default function BatchmatesPage() {
  return <Batchmates />;
}