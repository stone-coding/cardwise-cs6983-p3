import type { CardProduct, SpendCategory } from "@/lib/rewards/types";

/** Rates are stored as integer basis points (400 = 4%) and exposed as percent, like the HW4 catalog. */
export function percentToBasisPoints(percent: number): number {
  return Math.round(percent * 100);
}

export function basisPointsToPercent(basisPoints: number): number {
  return basisPoints / 100;
}

export type RateRow = { category: SpendCategory; rateBasisPoints: number };

export function ratesToRows(rates: CardProduct["rates"]): RateRow[] {
  return Object.entries(rates).map(([category, percent]) => ({
    category: category as SpendCategory,
    rateBasisPoints: percentToBasisPoints(percent),
  }));
}

export function rowsToRates(rows: RateRow[]): CardProduct["rates"] {
  const rates = { other: 0 } as CardProduct["rates"];
  for (const row of rows) rates[row.category] = basisPointsToPercent(row.rateBasisPoints);
  return rates;
}
