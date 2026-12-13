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

/** `bestCardIds`: every card with the best value on the row (ties included), sorted by card name. */
export type ComparisonRow =
  | { key: "annualFee"; cells: ComparisonCell<number>[]; bestCardIds: string[] }
  | {
      key: `rate:${SpendCategory}`;
      category: SpendCategory;
      cells: ComparisonCell<RateValue>[];
      bestCardIds: string[];
    }
  | { key: "welcomeBonus"; cells: ComparisonCell<string | null>[]; bestCardIds: string[] }
  | { key: "benefits"; cells: ComparisonCell<string[] | null>[]; bestCardIds: string[] };

export type ComparisonResult =
  { ok: true; cards: CatalogCard[]; rows: ComparisonRow[] } | { ok: false; error: ComparisonError };
