import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-12 flex max-w-xl flex-wrap gap-4 border-t border-slate-200 px-6 py-4 text-sm text-slate-600">
      <span>CardWise: an educational project. Reward figures are estimates.</span>
      <Link href="/privacy" className="underline">
        Privacy Policy
      </Link>
      <Link href="/terms" className="underline">
        Terms of Service
      </Link>
    </footer>
  );
}
