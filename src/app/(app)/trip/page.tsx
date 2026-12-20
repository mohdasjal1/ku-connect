import type { Metadata } from "next";
import { TripPlanner } from "@/features/trip/ui/TripPlanner";

// S14 Trip planner (T-12). Shared by visitors and students: the (app) layout gives visitors the public
// header and students the app shell (Q-06c). The page is static; the planner reads the API in the browser.
export const metadata: Metadata = { title: "Trip planner · KU Connect" };

export default function TripPage() {
  return <TripPlanner />;
}
