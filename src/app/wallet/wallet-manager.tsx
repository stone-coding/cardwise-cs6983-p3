"use client";

import { useState, type ReactNode } from "react";
import { formatCents } from "@/app/format";
import type { CatalogCard } from "@/lib/catalog/types";
import type { WalletError, WalletResult } from "@/lib/wallet/types";

const ERROR_MESSAGES: Record<WalletError, string> = {
  INVALID_USER: "Your session has expired. Sign in again to manage your wallet.",
  UNKNOWN_CARD: "That card is not in the CardWise catalog.",
  FORBIDDEN: "You can only change your own wallet.",
};
const UNEXPECTED_ERROR = "Something went wrong saving your wallet. Please try again.";

type WalletAction = (cardId: string) => Promise<WalletResult>;

export type WalletManagerProps = {
  /** The curated catalog, sorted by name. */
  catalog: CatalogCard[];
  /** Card-product IDs in the signed-in user's wallet. Never card numbers or other credentials. */
  walletCardIds: string[];
  /** Server actions bound to the authenticated user (the lead wires these to `requireUser()`). */
  onAdd: WalletAction;
  onRemove: WalletAction;
};

/** Presentational wallet editor: lists the user's cards and lets them add or remove catalog cards by ID. */
export function WalletManager({ catalog, walletCardIds, onAdd, onRemove }: WalletManagerProps) {
  const [cardIds, setCardIds] = useState<string[]>(walletCardIds);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const owned = catalog.filter((card) => cardIds.includes(card.id));
  const available = catalog.filter((card) => !cardIds.includes(card.id));

  async function run(action: WalletAction, cardId: string) {
    setPendingId(cardId);
    setError(null);
    try {
      const result = await action(cardId);
      if (result.ok) setCardIds(result.wallet.cardIds);
      else setError(ERROR_MESSAGES[result.error]);
    } catch {
      setError(UNEXPECTED_ERROR);
    } finally {
      setPendingId(null);
    }
  }

  const busy = pendingId !== null;

  return (
    <div className="space-y-6" aria-busy={busy}>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {busy ? "Saving your wallet…" : ""}
      </p>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Your wallet</h2>
        {owned.length === 0 ? (
          <p className="mt-2 text-slate-600">
            Your wallet is empty. Add the card products you own below to get rewards estimates.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {owned.map((card) => (
              <CardRow key={card.id} card={card}>
                <button
                  type="button"
                  onClick={() => run(onRemove, card.id)}
                  disabled={busy}
                  aria-label={`Remove ${card.name} from your wallet`}
                  className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-50"
                >
                  {pendingId === card.id ? "Removing…" : "Remove"}
                </button>
              </CardRow>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Add a card</h2>
        {available.length === 0 ? (
          <p className="mt-2 text-slate-600">Every catalog card is already in your wallet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {available.map((card) => (
              <CardRow key={card.id} card={card}>
                <button
                  type="button"
                  onClick={() => run(onAdd, card.id)}
                  disabled={busy}
                  aria-label={`Add ${card.name} to your wallet`}
                  className="rounded-md bg-slate-900 px-3 py-1 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {pendingId === card.id ? "Adding…" : "Add"}
                </button>
              </CardRow>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-slate-500">
        CardWise stores only which card products you hold, never card numbers, CVV, or bank details.
        Card names are fictional; fees and rates are simplified, illustrative estimates as of the
        date shown.
      </p>
    </div>
  );
}

function CardRow({ card, children }: { card: CatalogCard; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div>
        <p className="font-medium">{card.name}</p>
        <p className="text-sm text-slate-600">
          Annual fee {formatCents(card.annualFeeCents)} · data as of {card.asOfDate}
        </p>
      </div>
      {children}
    </li>
  );
}
