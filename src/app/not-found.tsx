import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-600">We couldn&apos;t find the page you were looking for.</p>
      <Link href="/" className="mt-4 inline-block underline">
        Back to the dashboard
      </Link>
    </main>
  );
}
