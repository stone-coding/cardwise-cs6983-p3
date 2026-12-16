import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/guards";
import { AuthStatus } from "./auth-status";
import { SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CardWise", template: "%s · CardWise" },
  description: "Estimate which card in your wallet earns the most rewards.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getOptionalUser();
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between px-6 py-3">
            <Link href="/" className="font-semibold">
              CardWise
            </Link>
            <AuthStatus />
          </div>
          {user && <SiteNav isAdmin={user.role === "ADMIN"} />}
        </header>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
