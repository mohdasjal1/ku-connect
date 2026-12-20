import type { Metadata } from "next";
import { Profile } from "@/features/profile/ui/Profile";

// S17 Profile and settings (T-14). Log out lives on this page.
export const metadata: Metadata = { title: "Profile · KU Connect" };

export default function ProfilePage() {
  return <Profile />;
}
