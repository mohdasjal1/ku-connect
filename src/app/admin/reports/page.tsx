import type { Metadata } from "next";
import { AdminReports } from "@/features/admin/ui/AdminReports";

// S21 Admin · Reports (T-16). AdminGate (layout) shows S25 to non-admins; the API checks the role (AC24).
export const metadata: Metadata = { title: "Reports · Admin · KU Connect" };

export default function AdminReportsPage() {
  return <AdminReports />;
}
