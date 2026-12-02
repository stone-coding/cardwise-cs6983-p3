import { CARD_CATALOG } from "@/lib/rewards/catalog";
import type { CardProduct } from "@/lib/rewards/types";
import type { Wallet, WalletCardIdsResult, WalletResult } from "./types";

export function createWallet(userId: string): WalletResult {
  if (userId.trim() === "") return { ok: false, error: "INVALID_USER" };
  return { ok: true, wallet: { userId, cardIds: [] } };
}

export function addCard(
  wallet: Wallet,
  requesterId: string,
  cardId: string,
  catalog: CardProduct[] = CARD_CATALOG,
): WalletResult {
  if (requesterId.trim() === "" || requesterId !== wallet.userId) {
    return { ok: false, error: "FORBIDDEN" };
  }
  if (!catalog.some((card) => card.id === cardId)) return { ok: false, error: "UNKNOWN_CARD" };
  if (wallet.cardIds.includes(cardId)) {
    return { ok: true, wallet: { userId: wallet.userId, cardIds: [...wallet.cardIds] } };
  }
  return { ok: true, wallet: { userId: wallet.userId, cardIds: [...wallet.cardIds, cardId] } };
}

export function removeCard(wallet: Wallet, requesterId: string, cardId: string): WalletResult {
  if (requesterId.trim() === "" || requesterId !== wallet.userId) {
    return { ok: false, error: "FORBIDDEN" };
  }
  return {
    ok: true,
    wallet: { userId: wallet.userId, cardIds: wallet.cardIds.filter((id) => id !== cardId) },
  };
}

export function getWalletCardIds(wallet: Wallet, requesterId: string): WalletCardIdsResult {
  if (requesterId.trim() === "" || requesterId !== wallet.userId) {
    return { ok: false, error: "FORBIDDEN" };
  }
  return { ok: true, cardIds: [...wallet.cardIds] };
}
