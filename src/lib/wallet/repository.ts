import { getCatalogCards } from "@/lib/catalog/repository";
import type { Db } from "@/lib/db";
import { optimizeRewards } from "@/lib/rewards/optimizer";
import type { SpendCategory } from "@/lib/rewards/types";
import type {
  Wallet,
  WalletCardsResult,
  WalletOptimizeInput,
  WalletOptimizeResult,
  WalletResult,
} from "./types";
import { addCard, getWalletCardIds, removeCard } from "./wallet";

/**
 * Persistent, user-scoped wallet (#4).
 *
 * Auth contract: `userId` is always the AUTHENTICATED user's id, supplied by the server-side
 * `requireUser()` guard. It is never a target id taken from the client, so a user can only
 * read or change their own `WalletCard` rows (A01). The pure HW5 wallet functions decide every
 * change (catalog allowlist, idempotent add, no-op remove); this module only loads and persists.
 */

const INVALID_USER = { ok: false, error: "INVALID_USER" } as const;

/** Loads the user's wallet, or null when the id is blank or names no existing user. */
async function loadWallet(db: Db, userId: string): Promise<Wallet | null> {
  if (userId.trim() === "") return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { walletCards: { select: { cardProductId: true }, orderBy: { cardProductId: "asc" } } },
  });
  return user && { userId, cardIds: user.walletCards.map((w) => w.cardProductId) };
}

/** Adds a DB-catalog card. Adding a card already in the wallet is a successful no-op. */
export async function addWalletCard(db: Db, userId: string, cardId: string): Promise<WalletResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return INVALID_USER;
  const result = addCard(wallet, userId, cardId, await getCatalogCards(db));
  if (result.ok) {
    await db.walletCard.createMany({
      data: [{ userId, cardProductId: cardId }],
      skipDuplicates: true,
    });
  }
  return result;
}

/** Removes a card. Removing a card that is not in the wallet is a successful no-op. */
export async function removeWalletCard(
  db: Db,
  userId: string,
  cardId: string,
): Promise<WalletResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return INVALID_USER;
  const result = removeCard(wallet, userId, cardId);
  if (result.ok) await db.walletCard.deleteMany({ where: { userId, cardProductId: cardId } });
  return result;
}

/** The user's wallet cards with full catalog details, sorted by card name (catalog order). */
export async function listWalletCards(db: Db, userId: string): Promise<WalletCardsResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return INVALID_USER;
  const ids = getWalletCardIds(wallet, userId);
  if (!ids.ok) return ids;
  const owned = new Set(ids.cardIds);
  return {
    ok: true,
    cards: (await getCatalogCards(db, { includeArchived: true })).filter((card) =>
      owned.has(card.id),
    ),
  };
}

/**
 * Ranks the user's own wallet cards for a purchase with the pure HW4 optimizer and DB catalog rates.
 * Returns the optimizer's result objects unchanged (INVALID_AMOUNT, INVALID_CATEGORY, EMPTY_WALLET, ties).
 */
export async function optimizeWallet(
  db: Db,
  userId: string,
  input: WalletOptimizeInput,
): Promise<WalletOptimizeResult> {
  const wallet = await loadWallet(db, userId);
  if (!wallet) return INVALID_USER;
  // The cast is safe: optimizeRewards validates the category against SPEND_CATEGORIES at runtime.
  const category = input.category as SpendCategory;
  return optimizeRewards(
    { amount: input.amount, category, walletCardIds: wallet.cardIds },
    // Archived cards stay usable for users who already hold them (#22 AC3).
    await getCatalogCards(db, { includeArchived: true }),
  );
}
