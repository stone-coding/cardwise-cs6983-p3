"use server";

import { revalidatePath } from "next/cache";
import { authorizeRequest } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { addWalletCard, removeWalletCard } from "@/lib/wallet/repository";
import type { WalletResult } from "@/lib/wallet/types";

/**
 * Wallet mutations. The user id always comes from the server-side session (A01),
 * never from the client; the client only sends a card-product ID, which the
 * repository validates against the catalog allowlist (A03).
 */
async function mutate(cardId: unknown, op: typeof addWalletCard): Promise<WalletResult> {
  const auth = await authorizeRequest("USER");
  if (!auth.ok) return { ok: false, error: "INVALID_USER" };
  if (typeof cardId !== "string") return { ok: false, error: "UNKNOWN_CARD" };
  const result = await op(getDb(), auth.user.id, cardId);
  if (result.ok) {
    revalidatePath("/wallet");
    revalidatePath("/optimizer");
  }
  return result;
}

export async function addCardAction(cardId: string): Promise<WalletResult> {
  return mutate(cardId, addWalletCard);
}

export async function removeCardAction(cardId: string): Promise<WalletResult> {
  return mutate(cardId, removeWalletCard);
}
