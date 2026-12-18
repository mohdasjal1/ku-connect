import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/ui/PublicShell";
import { ForgotPasswordForm } from "@/features/auth/ui/ForgotPasswordForm";

// S04 Forgot password (FR-007).
export const metadata: Metadata = { title: "Reset your password · KU Connect" };

export default function ForgotPasswordPage() {
  return (
    <PublicShell
      action={
        <Link href="/login" className="kc-link">
          Back to log in
        </Link>
      }
    >
      <div className="kc-center">
        <ForgotPasswordForm />
      </div>
    </PublicShell>
  );
}
