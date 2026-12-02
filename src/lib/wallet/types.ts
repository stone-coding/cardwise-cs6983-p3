/** A user's wallet: card-product IDs only. Never card numbers, CVV, or bank data. */
export type Wallet = { userId: string; cardIds: string[] };

export type WalletError = "INVALID_USER" | "UNKNOWN_CARD" | "FORBIDDEN";

export type WalletResult = { ok: true; wallet: Wallet } | { ok: false; error: WalletError };

export type WalletCardIdsResult = { ok: true; cardIds: string[] } | { ok: false; error: WalletError };
