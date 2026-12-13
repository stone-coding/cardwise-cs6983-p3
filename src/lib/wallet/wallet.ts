import { CARD_CATALOG } from "@/lib/rewards/catalog";
import type { CardProduct } from "@/lib/rewards/types";
import type { Wallet, WalletCardIdsResult, WalletError, WalletResult } from "./types";

const FORBIDDEN = { ok: false, error: "FORBIDDEN" } as const satisfies {
  ok: false;
  error: WalletError;
};

function isBlank(value: string): boolean {
  return value.trim() === "";
}

/** A01: only the wallet's owner may read or change it. Blank requesters are never owners. */
function isOwner(wallet: Wallet, requesterId: string): boolean {
  return !isBlank(requesterId) && requesterId === wallet.userId;
}

function withCardIds(wallet: Wallet, cardIds: string[]): WalletResult {
  return { ok: true, wallet: { userId: wallet.userId, cardIds } };
}

export function createWallet(userId: string): WalletResult {
  if (isBlank(userId)) return { ok: false, error: "INVALID_USER" };
  return { ok: true, wallet: { userId, cardIds: [] } };
}

/** Adds a catalog card (allowlisted by exact ID). Adding a card already in the wallet is a no-op. */
export function addCard(
  wallet: Wallet,
  requesterId: string,
  cardId: string,
  catalog: CardProduct[] = CARD_CATALOG,
): WalletResult {
  if (!isOwner(wallet, requesterId)) return FORBIDDEN;
  if (!catalog.some((card) => card.id === cardId)) return { ok: false, error: "UNKNOWN_CARD" };
  const cardIds = wallet.cardIds.includes(cardId)
    ? [...wallet.cardIds]
    : [...wallet.cardIds, cardId];
  return withCardIds(wallet, cardIds);
}

/** Removes a card if present. Not checked against the catalog, so retired cards can still be removed. */
export function removeCard(wallet: Wallet, requesterId: string, cardId: string): WalletResult {
  if (!isOwner(wallet, requesterId)) return FORBIDDEN;
  return withCardIds(
    wallet,
    wallet.cardIds.filter((id) => id !== cardId),
  );
}

/** Returns a copy of the owner's card IDs, ready to pass to optimizeRewards as walletCardIds. */
export function getWalletCardIds(wallet: Wallet, requesterId: string): WalletCardIdsResult {
  if (!isOwner(wallet, requesterId)) return FORBIDDEN;
  return { ok: true, cardIds: [...wallet.cardIds] };
}
