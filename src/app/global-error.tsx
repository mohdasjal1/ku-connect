"use client";

import "./globals.css";

// Last-resort error page when the root layout itself fails. Plain markup, same copy as S23.
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="kc-state kc-state-page">
          <h1 className="kc-state-title">Something went wrong on our side</h1>
          <p>We couldn&apos;t load this page. Nothing you did caused it. Try again in a minute.</p>
          <button type="button" className="kc-btn kc-btn-primary" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
