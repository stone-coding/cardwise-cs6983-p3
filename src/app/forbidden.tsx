import Link from "next/link";

/** Shown with HTTP 403 when `forbidden()` runs, e.g. a signed-in non-admin opening /admin. */
export default function Forbidden() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Access denied</h1>
      <p className="mt-2 text-slate-600">
        You don&apos;t have permission to view this page. Catalog editing is limited to admins.
      </p>
      <Link href="/" className="mt-4 inline-block underline">
        Back to the dashboard
      </Link>
    </main>
  );
}
