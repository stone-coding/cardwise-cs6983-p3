"use client";

import Link from "next/link";

/** Fallback for routes without their own error boundary (dashboard, legal pages). */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl p-6">
      <p role="alert" className="text-red-700">
        Something went wrong loading this page. No data was changed.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
        >
          Try again
        </button>
        <Link href="/" className="underline">
          Back to the dashboard
        </Link>
      </div>
    </main>
  );
}
