import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";

// PLACEHOLDER until T-15 builds this admin screen.
export const metadata: Metadata = { title: "Users · Admin · KU Connect" };

export default function AdminUsersPage() {
  return <Placeholder title="Users" icon="user" task="T-15" />;
}