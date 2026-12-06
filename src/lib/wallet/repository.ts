import { getCatalogCards } from "@/lib/catalog/repository";
import type { Db } from "@/lib/db";
import { optimizeRewards } from "@/lib/rewards/optimizer";
import type { SpendCategory } from "@/lib/rewards/types";
import type { Wallet, WalletCardsResult, WalletOptimizeInput, WalletOptimizeResult, WalletResult } from "./types";
import { addCard, getWalletCardIds, removeCard } from "./wallet";

async function loadWallet(db: Db, userId: string): Promise<Wallet | null> {
  if (userId.trim() === "") return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { walletCards: { select: { cardProductId: true }, orderBy: { cardProductId: "asc" } } },
  });
  if (!user) return null;
  return { userId, cardIds: user.walletCards.map((w) => w.cardProductId) };
}

export async function addWalletCard(db: Db, userId: string, cardId: string): Promise<WalletResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return { ok: false, error: "INVALID_USER" };
  const result = addCard(wallet, userId, cardId, await getCatalogCards(db));
  if (!result.ok) return result;
  await db.walletCard.createMany({ data: [{ userId, cardProductId: cardId }], skipDuplicates: true });
  return result;
}

export async function removeWalletCard(db: Db, userId: string, cardId: string): Promise<WalletResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return { ok: false, error: "INVALID_USER" };
  const result = removeCard(wallet, userId, cardId);
  if (!result.ok) return result;
  await db.walletCard.deleteMany({ where: { userId, cardProductId: cardId } });
  return result;
}

export async function listWalletCards(db: Db, userId: string): Promise<WalletCardsResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return { ok: false, error: "INVALID_USER" };
  const ids = getWalletCardIds(wallet, userId);
  if (!ids.ok) return ids;
  const catalog = await getCatalogCards(db);
  return { ok: true, cards: catalog.filter((card) => ids.cardIds.includes(card.id)) };
}

export async function optimizeWallet(
  db: Db,
  userId: string,
  input: WalletOptimizeInput,
): Promise<WalletOptimizeResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return { ok: false, error: "INVALID_USER" };
  return optimizeRewards(
    { amount: input.amount, category: input.category as SpendCategory, walletCardIds: wallet.cardIds },
    await getCatalogCards(db),
  );
}
