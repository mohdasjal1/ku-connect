import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter_Tight } from "next/font/google";
import "./globals.css";

// Approved fonts (design/DESIGN_SYSTEM.md §3), self-hosted by next/font at build time: no runtime Google
// request. The CSS variables feed --font-display and --font-sans in src/styles/tokens.css.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });

export const metadata: Metadata = {
  title: "KU Connect",
  description: "Meet your batch before day one. A student project, not an official University of Karachi service.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
