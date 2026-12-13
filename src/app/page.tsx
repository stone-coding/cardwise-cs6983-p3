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
      </nav>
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
