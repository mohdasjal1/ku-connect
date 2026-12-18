import type { Metadata } from "next";
import "./globals.css";

// Fonts and design tokens (Bricolage Grotesque, Inter Tight) are added in T-01.
export const metadata: Metadata = {
  title: "KU Connect",
  description: "Meet your batch before day one. A student project, not an official University of Karachi service.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
