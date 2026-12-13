import { parseAmount } from "@/lib/rewards/parse-amount";
import type { SpendCategory } from "@/lib/rewards/types";

export type AnnualFeeQuery = Record<string, string | string[] | undefined>;

export const SPEND_FIELDS: Record<SpendCategory, string> = {
  dining: "spendDining",
  groceries: "spendGroceries",
  travel: "spendTravel",
  other: "spendOther",
};

export const BENEFIT_FIELDS = ["benefit1", "benefit2", "benefit3"] as const;

export type AnnualFeeQueryError = "INVALID_CARD" | "INVALID_SPEND" | "INVALID_BENEFIT";

export type ParsedAnnualFeeQuery =
  | {
      ok: true;
      cardId: string;
      annualSpendByCategory: Record<SpendCategory, number>;
      usedBenefitValues: number[];
    }
  | { ok: false; error: AnnualFeeQueryError };

const BLANK = Symbol("blank");
const INVALID = Symbol("invalid");

/** One optional amount field: blank/missing, a plain decimal, or invalid (repeated or malformed). */
function readAmount(raw: string | string[] | undefined): number | typeof BLANK | typeof INVALID {
  if (Array.isArray(raw)) return INVALID;
  if (raw === undefined || raw.trim() === "") return BLANK;
  return parseAmount(raw) ?? INVALID;
}

/**
 * Reads the `/annual-fee` query string. Checks shape only (plain decimals, no arrays);
 * bounds and the catalog allowlist are checked later by `analyzeCatalogCard`.
 */
export function parseAnnualFeeQuery(query: AnnualFeeQuery): ParsedAnnualFeeQuery {
  const card = query.card;
  if (typeof card !== "string" || card.trim() === "") return { ok: false, error: "INVALID_CARD" };

  const annualSpendByCategory = { dining: 0, groceries: 0, travel: 0, other: 0 };
  for (const [category, field] of Object.entries(SPEND_FIELDS) as [SpendCategory, string][]) {
    const amount = readAmount(query[field]);
    if (amount === INVALID) return { ok: false, error: "INVALID_SPEND" };
    if (amount !== BLANK) annualSpendByCategory[category] = amount;
  }

  const usedBenefitValues: number[] = [];
  for (const field of BENEFIT_FIELDS) {
    const amount = readAmount(query[field]);
    if (amount === INVALID) return { ok: false, error: "INVALID_BENEFIT" };
    if (amount !== BLANK) usedBenefitValues.push(amount);
  }

  return { ok: true, cardId: card.trim(), annualSpendByCategory, usedBenefitValues };
}
