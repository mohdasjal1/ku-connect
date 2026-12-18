import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicShell } from "@/components/ui/PublicShell";
import { ResetPasswordForm } from "@/features/auth/ui/ResetPasswordForm";

// S24 Set new password (FR-007, Q-06a). Reached from the reset email via /auth/callback, which sets the
// recovery session or adds ?error=expired.
export const metadata: Metadata = { title: "Set a new password · KU Connect" };

async function ResetWithParams({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { error } = await searchParams;
  return <ResetPasswordForm expired={error === "expired"} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <PublicShell
      action={
        <Link href="/login" className="kc-link">
          Back to log in
        </Link>
      }
    >
      <div className="kc-center">
        {/* Neutral fallback: never flash the form when the link turns out to be expired. */}
        <Suspense
          fallback={
            <section className="kc-auth-card" aria-busy="true">
              <h1 className="kc-h1">Set a new password</h1>
            </section>
          }
        >
          <ResetWithParams searchParams={searchParams} />
        </Suspense>
      </div>
    </PublicShell>
  );
}
