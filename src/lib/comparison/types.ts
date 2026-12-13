import type { CatalogCard } from "@/lib/catalog/types";
import type { SpendCategory } from "@/lib/rewards/types";

export const MIN_COMPARE_CARDS = 2;
export const MAX_COMPARE_CARDS = 3;

export type ComparisonError =
  "TOO_FEW_CARDS" | "TOO_MANY_CARDS" | "DUPLICATE_CARD" | "UNKNOWN_CARD";

/** One card's value in a row. A `null` value means the catalog does not list it (UI: "Not listed"). */
export type ComparisonCell<T> = { cardId: string; value: T };

/** `isBase` is true when the card does not list the category and earns its `other` rate. */
export type RateValue = { percent: number; isBase: boolean };

export type ComparisonRow =
  | { key: "annualFee"; cells: ComparisonCell<number>[] }
  | { key: `rate:${SpendCategory}`; category: SpendCategory; cells: ComparisonCell<RateValue>[] }
  | { key: "welcomeBonus"; cells: ComparisonCell<string | null>[] }
  | { key: "benefits"; cells: ComparisonCell<string[] | null>[] };

export type ComparisonResult =
  { ok: true; cards: CatalogCard[]; rows: ComparisonRow[] } | { ok: false; error: ComparisonError };
