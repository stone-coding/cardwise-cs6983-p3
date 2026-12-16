import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCatalogCards } from "@/lib/catalog/repository";
import { requireUser } from "@/lib/auth/guards";
import { signInPath } from "@/lib/auth/route-protection";
import { getDb } from "@/lib/db";
import { listWalletCards } from "@/lib/wallet/repository";
import { addCardAction, removeCardAction } from "./actions";
import { WalletManager } from "./wallet-manager";

export const metadata: Metadata = { title: "Your wallet" };

export default async function WalletPage() {
  const user = await requireUser("/wallet");
  const db = getDb();
  const [catalog, wallet] = await Promise.all([getCatalogCards(db), listWalletCards(db, user.id)]);
  if (!wallet.ok) redirect(signInPath("/wallet"));
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Your wallet</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Add the card <em>products</em> you own. CardWise never asks for card numbers, CVV, or bank
        details.
      </p>
      <WalletManager
        catalog={catalog}
        walletCardIds={wallet.cards.map((c) => c.id)}
        onAdd={addCardAction}
        onRemove={removeCardAction}
      />
    </main>
  );
}
