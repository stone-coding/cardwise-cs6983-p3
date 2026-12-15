import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RewardsOptimizer } from "@/app/rewards-optimizer";
import { requireUser } from "@/lib/auth/guards";
import { signInPath } from "@/lib/auth/route-protection";
import { getDb } from "@/lib/db";
import { listWalletCards } from "@/lib/wallet/repository";

export const metadata: Metadata = { title: "Rewards Optimizer" };

export default async function OptimizerPage() {
  const user = await requireUser("/optimizer");
  const wallet = await listWalletCards(getDb(), user.id);
  if (!wallet.ok) redirect(signInPath("/optimizer"));
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Rewards Optimizer</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Find the card in your wallet that earns the most on a purchase.
      </p>
      <RewardsOptimizer walletCards={wallet.cards} walletHref="/wallet" />
    </main>
  );
}
