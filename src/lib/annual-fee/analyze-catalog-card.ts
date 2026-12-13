import type { CatalogCard } from "@/lib/catalog/types";
import { annualNetValue, compareNetValue, describeComparison } from "./annual-fee";
import type { AnnualNetValueError, AnnualNetValueInput, FeeComparison } from "./types";

export type AnalyzeCatalogCardInput = {
  cardId: string;
  annualSpendByCategory: AnnualNetValueInput["annualSpendByCategory"];
  usedBenefitValues: number[];
};

export type AnalyzeCatalogCardResult =
  | {
      ok: true;
      cardName: string;
      rewardsCents: number;
      benefitsCents: number;
      annualFeeCents: number;
      netValueCents: number;
      comparison: FeeComparison;
      description: string;
    }
  | { ok: false; error: AnnualNetValueError | "UNKNOWN_CARD" };

/** Runs the pure annual-fee calculator on a DB catalog card, compared with a no-fee $0 baseline. */
export function analyzeCatalogCard(
  catalog: CatalogCard[],
  input: AnalyzeCatalogCardInput,
): AnalyzeCatalogCardResult {
  const card = catalog.find((c) => c.id === input.cardId);
  if (!card) return { ok: false, error: "UNKNOWN_CARD" };

  const result = annualNetValue({
    card: { id: card.id, name: card.name, rates: card.rates, annualFee: card.annualFeeCents / 100 },
    annualSpendByCategory: input.annualSpendByCategory,
    usedBenefitValues: input.usedBenefitValues,
  });
  if (!result.ok) return result;

  const comparison = compareNetValue(result.netValueCents);
  return {
    ok: true,
    cardName: card.name,
    rewardsCents: result.rewardsCents,
    benefitsCents: result.benefitsCents,
    annualFeeCents: result.annualFeeCents,
    netValueCents: result.netValueCents,
    comparison,
    description: describeComparison(comparison),
  };
}
