import { toNonNegativeCents } from "@/lib/money";
import { isSpendCategory, rateFor, rewardCentsFor } from "@/lib/rewards/optimizer";
import type {
  AnnualFeeCard,
  AnnualNetValueInput,
  AnnualNetValueResult,
  FeeComparison,
} from "./types";

/** Sums dollar amounts as integer cents; null if any amount is negative, non-finite, or over the cap. */
function sumCents(amounts: number[]): number | null {
  let total = 0;
  for (const amount of amounts) {
    const cents = toNonNegativeCents(amount);
    if (cents === null) return null;
    total += cents;
  }
  return total;
}

/** Estimated yearly rewards; each category is rounded to whole cents before summing. */
function annualRewardsCents(
  card: AnnualFeeCard,
  spendByCategory: AnnualNetValueInput["annualSpendByCategory"],
): number | "INVALID_CATEGORY" | "INVALID_SPEND" {
  let total = 0;
  for (const [category, amount] of Object.entries(spendByCategory)) {
    if (!isSpendCategory(category)) return "INVALID_CATEGORY";
    const spendCents = toNonNegativeCents(amount ?? Number.NaN);
    if (spendCents === null) return "INVALID_SPEND";
    total += rewardCentsFor(spendCents, rateFor(card, category));
  }
  return total;
}

/** Net value = estimated rewards + benefits the user entered − annual fee, in integer cents. */
export function annualNetValue(input: AnnualNetValueInput): AnnualNetValueResult {
  const annualFeeCents = toNonNegativeCents(input.card.annualFee);
  if (annualFeeCents === null) return { ok: false, error: "INVALID_ANNUAL_FEE" };

  const rewardsCents = annualRewardsCents(input.card, input.annualSpendByCategory);
  if (typeof rewardsCents === "string") return { ok: false, error: rewardsCents };

  const benefitsCents = sumCents(input.usedBenefitValues);
  if (benefitsCents === null) return { ok: false, error: "INVALID_BENEFIT" };

  return {
    ok: true,
    rewardsCents,
    benefitsCents,
    annualFeeCents,
    netValueCents: rewardsCents + benefitsCents - annualFeeCents,
  };
}

/** Compares the kept card's net value with an alternative's; omitting it means a $0 no-fee baseline. */
export function compareNetValue(keepNetCents: number, alternativeNetCents = 0): FeeComparison {
  const differenceCents = keepNetCents - alternativeNetCents;
  const outcome =
    differenceCents > 0 ? "KEEP_HIGHER" : differenceCents < 0 ? "ALTERNATIVE_HIGHER" : "EQUAL";
  return { differenceCents, outcome };
}

const BASIS = "based on the values you entered";

/** Neutral, estimate-only wording. Never phrased as advice. */
export function describeComparison({ differenceCents, outcome }: FeeComparison): string {
  const dollars = `$${(Math.abs(differenceCents) / 100).toFixed(2)}`;
  switch (outcome) {
    case "KEEP_HIGHER":
      return `Estimate: keeping this card returns about ${dollars} more per year than the alternative, ${BASIS}.`;
    case "ALTERNATIVE_HIGHER":
      return `Estimate: the alternative returns about ${dollars} more per year than keeping this card, ${BASIS}.`;
    case "EQUAL":
      return `Estimate: both options return about the same value per year, ${BASIS}.`;
  }
}
