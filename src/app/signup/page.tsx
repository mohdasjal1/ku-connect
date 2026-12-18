import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/ui/PublicShell";
import { SignupWizard } from "@/features/auth/ui/SignupWizard";

// S03 Sign up in 3 steps (FR-002…FR-004; AC1, AC2).
export const metadata: Metadata = { title: "Join your batch · KU Connect" };

export default function SignupPage() {
  return (
    <PublicShell
      actionLead="Already have an account?"
      leadOnPhone={false}
      action={
        <Link href="/login" className="kc-link">
          Log in
        </Link>
      }
    >
      <SignupWizard />
    </PublicShell>
  );
}
