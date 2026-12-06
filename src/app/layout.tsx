import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { AuthStatus } from "./auth-status";
import { SiteFooter } from "./site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardWise",
  description: "Estimate which card in your wallet earns the most rewards.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <Link href="/" className="font-semibold">
            CardWise
          </Link>
          <AuthStatus />
        </header>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
