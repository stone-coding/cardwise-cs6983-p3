import type { CardProduct, SpendCategory } from "@/lib/rewards/types";

/** A card product plus its annual fee in dollars. Fees move into the Prisma catalog with #2. */
export type AnnualFeeCard = CardProduct & { annualFee: number };

export type AnnualNetValueInput = {
  card: AnnualFeeCard;
  /** Estimated yearly spend per category, in dollars. */
  annualSpendByCategory: Partial<Record<SpendCategory, number>>;
  /** Dollar values of benefits the user says they actually use. Only these count. */
  usedBenefitValues: number[];
};

export type AnnualNetValueError =
  | "INVALID_SPEND"
  | "INVALID_BENEFIT"
  | "INVALID_ANNUAL_FEE"
  | "INVALID_CATEGORY";

export type AnnualNetValueResult =
  | {
      ok: true;
      rewardsCents: number;
      benefitsCents: number;
      annualFeeCents: number;
      netValueCents: number;
    }
  | { ok: false; error: AnnualNetValueError };

export type ComparisonOutcome = "KEEP_HIGHER" | "ALTERNATIVE_HIGHER" | "EQUAL";

export type FeeComparison = { differenceCents: number; outcome: ComparisonOutcome };
