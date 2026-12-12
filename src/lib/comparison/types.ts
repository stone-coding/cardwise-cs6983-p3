import type { CatalogCard } from "@/lib/catalog/types";

export const MIN_COMPARE_CARDS = 2;
export const MAX_COMPARE_CARDS = 3;

export type ComparisonError =
  "TOO_FEW_CARDS" | "TOO_MANY_CARDS" | "DUPLICATE_CARD" | "UNKNOWN_CARD";

export type ComparisonResult =
  { ok: true; cards: CatalogCard[] } | { ok: false; error: ComparisonError };
