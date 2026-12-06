import type { CatalogCard } from "@/lib/catalog/types";
import type { OptimizerResult } from "@/lib/rewards/types";

/** A user's wallet: card-product IDs only. Never card numbers, CVV, or bank data. */
export type Wallet = { userId: string; cardIds: string[] };

export type WalletError = "INVALID_USER" | "UNKNOWN_CARD" | "FORBIDDEN";

export type WalletResult = { ok: true; wallet: Wallet } | { ok: false; error: WalletError };

export type WalletCardIdsResult = { ok: true; cardIds: string[] } | { ok: false; error: WalletError };

/** Wallet cards with the catalog details the UI shows (name, annual fee, as-of date), sorted by name. */
export type WalletCardsResult =
  | { ok: true; cards: CatalogCard[] }
  | { ok: false; error: WalletError };

/** `category` is a raw string from the request; `optimizeRewards` checks it against the allowlist. */
export type WalletOptimizeInput = { amount: number; category: string };

export type WalletOptimizeResult = OptimizerResult | { ok: false; error: "INVALID_USER" };
