import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/ui/PublicShell";
import { DemoAccounts } from "@/features/auth/ui/DemoAccounts";
import { LoginForm } from "@/features/auth/ui/LoginForm";

// S02 Log in (FR-005, FR-006; AC3, AC22). Signed-in users never see it: src/proxy.ts redirects them.
// Fully static: LoginForm reads ?next= in the browser when it submits.
export const metadata: Metadata = { title: "Log in · KU Connect" };

export default function LoginPage() {
  return (
    <PublicShell
      actionLead="New here?"
      action={
        <Link href="/signup" className="kc-link">
          Sign up
        </Link>
      }
    >
      <div className="kc-login">
        <div className="kc-login-card">
          <LoginForm />
        </div>
        <DemoAccounts />
      </div>
    </PublicShell>
  );
}
