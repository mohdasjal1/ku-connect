import type { Metadata } from "next";
import { AdminUsers } from "@/features/admin/ui/AdminUsers";

// S20 Admin · Users (T-15). AdminGate (layout) shows S25 to non-admins; the API checks the role (AC24).
export const metadata: Metadata = { title: "Users · Admin · KU Connect" };

export default function AdminUsersPage() {
  return <AdminUsers />;
}