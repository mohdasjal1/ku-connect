import type { Metadata } from "next";
import { Placeholder } from "@/components/shell/Placeholder";
import { LogOutButton } from "@/components/shell/LogOutButton";

// PLACEHOLDER until T-14 builds S17 Profile and settings. Log out lives here meanwhile, so the demo
// always has a way to sign out.
export const metadata: Metadata = { title: "Profile · KU Connect" };

export default function ProfilePage() {
  return (
    <Placeholder title="Profile and settings" icon="user" task="T-14">
      <LogOutButton />
    </Placeholder>
  );
}
