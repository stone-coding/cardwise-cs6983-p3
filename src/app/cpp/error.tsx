"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <p role="alert" className="text-red-700">
        Something went wrong loading the calculator. Nothing you entered was saved.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded bg-slate-900 px-4 py-2 text-white"
      >
        Try again
      </button>
    </main>
  );
}
