import { toNonNegativeCents } from "@/lib/money";
import { rateFor } from "@/lib/rewards/optimizer";
import { SPEND_CATEGORIES, type SpendCategory } from "@/lib/rewards/types";
import type { AnnualNetValueInput, AnnualNetValueResult, FeeComparison } from "./types";

export function annualNetValue(input: AnnualNetValueInput): AnnualNetValueResult {
  const annualFeeCents = toNonNegativeCents(input.card.annualFee);
  if (annualFeeCents === null) return { ok: false, error: "INVALID_ANNUAL_FEE" };

  let rewardsCents = 0;
  for (const [key, amount] of Object.entries(input.annualSpendByCategory)) {
    if (!(SPEND_CATEGORIES as readonly string[]).includes(key)) {
      return { ok: false, error: "INVALID_CATEGORY" };
    }
    const spendCents = toNonNegativeCents(amount as number);
    if (spendCents === null) return { ok: false, error: "INVALID_SPEND" };
    rewardsCents += Math.round((spendCents * rateFor(input.card, key as SpendCategory)) / 100);
  }

  let benefitsCents = 0;
  for (const value of input.usedBenefitValues) {
    const cents = toNonNegativeCents(value);
    if (cents === null) return { ok: false, error: "INVALID_BENEFIT" };
    benefitsCents += cents;
  }

  return {
    ok: true,
    rewardsCents,
    benefitsCents,
    annualFeeCents,
    netValueCents: rewardsCents + benefitsCents - annualFeeCents,
  };
}

export function compareNetValue(keepNetCents: number, alternativeNetCents = 0): FeeComparison {
  const differenceCents = keepNetCents - alternativeNetCents;
  if (differenceCents > 0) return { differenceCents, outcome: "KEEP_HIGHER" };
  if (differenceCents < 0) return { differenceCents, outcome: "ALTERNATIVE_HIGHER" };
  return { differenceCents, outcome: "EQUAL" };
}

export function describeComparison(comparison: FeeComparison): string {
  const dollars = `$${(Math.abs(comparison.differenceCents) / 100).toFixed(2)}`;
  if (comparison.outcome === "KEEP_HIGHER") {
    return `Estimate: keeping this card returns about ${dollars} more per year than the alternative, based on the values you entered.`;
  }
  if (comparison.outcome === "ALTERNATIVE_HIGHER") {
    return `Estimate: the alternative returns about ${dollars} more per year than keeping this card, based on the values you entered.`;
  }
  return "Estimate: both options return about the same value per year, based on the values you entered.";
}
