import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Revenue Engine Baseline",
  description: "Find which sales lever moves your operating income most, and what is blocking it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <Link href="/" className="brand">Revenue Engine Baseline</Link>
          <Link href="/analyze">Analyze</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
