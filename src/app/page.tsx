import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/guards";

export default async function Home() {
  const user = await getOptionalUser();
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">CardWise</h1>
      <p className="mt-2 text-slate-600">
        Estimate which credit card in your wallet earns the most. Rates are illustrative estimates,
        not guaranteed rewards.
      </p>
      <nav className="mt-6 grid gap-3" aria-label="Modules">
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/optimizer"
        >
          <span className="font-medium">Rewards Optimizer</span>
          <span className="block text-sm text-slate-600">
            Best card in your wallet for a purchase
          </span>
        </Link>
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/compare"
        >
          <span className="font-medium">Card Comparison</span>
          <span className="block text-sm text-slate-600">
            Compare two or three cards side by side
          </span>
        </Link>
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/cpp"
        >
          <span className="font-medium">Travel Points Calculator</span>
          <span className="block text-sm text-slate-600">
            Cents per point on a redemption, compared with paying cash
          </span>
        </Link>
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/wallet"
        >
          <span className="font-medium">Your wallet</span>
          <span className="block text-sm text-slate-600">
            Add or remove the card products you own
          </span>
        </Link>
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/tracker"
        >
          <span className="font-medium">Welcome Bonus Tracker</span>
          <span className="block text-sm text-slate-600">
            Progress toward each bonus spending target and deadline
          </span>
        </Link>
        <Link
          className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
          href="/annual-fee"
        >
          <span className="font-medium">Annual Fee Analyzer</span>
          <span className="block text-sm text-slate-600">
            Do a card&apos;s rewards and benefits cover its fee?
          </span>
        </Link>
      </nav>
      {user?.role === "ADMIN" && (
        <p className="mt-6 text-sm">
          <Link className="underline" href="/admin">
            Catalog admin
          </Link>{" "}
          <span className="text-slate-600">(admins only; enforced on the server)</span>
        </p>
      )}
      {!user && (
        <p className="mt-6 text-sm text-slate-600">
          <Link className="underline" href="/signin">
            Sign in
          </Link>{" "}
          to save your wallet.
        </p>
      )}
    </main>
  );
}
