import { describe, expect, it } from "vitest";
import { annualNetValue, compareNetValue, describeComparison } from "@/lib/annual-fee/annual-fee";
import type { AnnualFeeCard, AnnualNetValueInput } from "@/lib/annual-fee/types";

/** Illustrative card: 4% dining, 3% groceries, 1% everything else, $95 fee. */
const PREMIUM: AnnualFeeCard = {
  id: "cw-test-premium",
  name: "Test Premium",
  rates: { dining: 4, groceries: 3, other: 1 },
  annualFee: 95,
};

function okNet(input: AnnualNetValueInput) {
  const result = annualNetValue(input);
  if (!result.ok) throw new Error(`expected ok result, got ${result.error}`);
  return result;
}

describe("annualNetValue — net value in integer cents (AC1)", () => {
  it("returns a positive net value: rewards + used benefits − fee", () => {
    // dining 3000 × 4% = 120.00, groceries 2000 × 3% = 60.00, other 1000 × 1% = 10.00
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { dining: 3000, groceries: 2000, other: 1000 },
      usedBenefitValues: [50],
    });
    expect(result).toEqual({
      ok: true,
      rewardsCents: 19_000,
      benefitsCents: 5_000,
      annualFeeCents: 9_500,
      netValueCents: 14_500,
    });
  });

  it("returns exactly zero when rewards and benefits equal the fee", () => {
    // dining 2000 × 4% = 80.00 + 15.00 benefit − 95.00 fee = 0
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { dining: 2000 },
      usedBenefitValues: [15],
    });
    expect(result.netValueCents).toBe(0);
  });

  it("returns a negative net value when the fee exceeds the value received", () => {
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { other: 1000 },
      usedBenefitValues: [],
    });
    expect(result.netValueCents).toBe(-8_500);
  });

  it("uses the card's 'other' rate for a category without its own rate", () => {
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { travel: 1000 },
      usedBenefitValues: [],
    });
    expect(result.rewardsCents).toBe(1_000);
  });

  it("rounds each category's reward to whole cents without floating-point drift", () => {
    // 12.34 × 4% = 0.4936 → 49¢ ; 0.10 × 3% = 0.003 → 0¢
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { dining: 12.34, groceries: 0.1 },
      usedBenefitValues: [0.1, 0.2],
    });
    expect(result.rewardsCents).toBe(49);
    expect(result.benefitsCents).toBe(30);
  });

  it("handles a no-fee card and no spend", () => {
    const noFee: AnnualFeeCard = {
      id: "cw-test-free",
      name: "Test Free",
      rates: { other: 2 },
      annualFee: 0,
    };
    expect(okNet({ card: noFee, annualSpendByCategory: {}, usedBenefitValues: [] })).toEqual({
      ok: true,
      rewardsCents: 0,
      benefitsCents: 0,
      annualFeeCents: 0,
      netValueCents: 0,
    });
  });
});

describe("annualNetValue — only user-entered benefit values count (AC2)", () => {
  it("adds nothing for benefits when the user enters none", () => {
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: { dining: 1000 },
      usedBenefitValues: [],
    });
    expect(result.benefitsCents).toBe(0);
  });

  it("sums exactly the benefit values the user entered", () => {
    const result = okNet({
      card: PREMIUM,
      annualSpendByCategory: {},
      usedBenefitValues: [100, 25.5, 0],
    });
    expect(result.benefitsCents).toBe(12_550);
  });
});

describe("annualNetValue — input validation (AC3, A03)", () => {
  it.each([-1, -0.01, Number.NaN, Number.POSITIVE_INFINITY, 1_000_001])(
    "rejects an invalid spend amount (%s)",
    (amount) => {
      expect(
        annualNetValue({
          card: PREMIUM,
          annualSpendByCategory: { dining: amount },
          usedBenefitValues: [],
        }),
      ).toEqual({ ok: false, error: "INVALID_SPEND" });
    },
  );

  it.each([-5, Number.NaN, Number.NEGATIVE_INFINITY, 1_000_001])(
    "rejects an invalid benefit value (%s)",
    (value) => {
      expect(
        annualNetValue({
          card: PREMIUM,
          annualSpendByCategory: {},
          usedBenefitValues: [10, value],
        }),
      ).toEqual({ ok: false, error: "INVALID_BENEFIT" });
    },
  );

  it.each([-95, Number.NaN, 1_000_001])("rejects an invalid annual fee (%s)", (annualFee) => {
    expect(
      annualNetValue({
        card: { ...PREMIUM, annualFee },
        annualSpendByCategory: {},
        usedBenefitValues: [],
      }),
    ).toEqual({ ok: false, error: "INVALID_ANNUAL_FEE" });
  });

  it.each(["entertainment", "__proto__", "Dining"])(
    "rejects a category outside the allowlist (%j)",
    (key) => {
      const annualSpendByCategory = JSON.parse(`{${JSON.stringify(key)}: 100}`);
      expect(
        annualNetValue({ card: PREMIUM, annualSpendByCategory, usedBenefitValues: [] }),
      ).toEqual({
        ok: false,
        error: "INVALID_CATEGORY",
      });
    },
  );
});

describe("compareNetValue — keep vs alternative", () => {
  it("reports how much more the kept card is estimated to return", () => {
    expect(compareNetValue(14_500, 9_000)).toEqual({
      differenceCents: 5_500,
      outcome: "KEEP_HIGHER",
    });
  });

  it("reports when the alternative is estimated to return more", () => {
    expect(compareNetValue(-8_500, 2_000)).toEqual({
      differenceCents: -10_500,
      outcome: "ALTERNATIVE_HIGHER",
    });
  });

  it("reports equal estimates", () => {
    expect(compareNetValue(3_000, 3_000)).toEqual({ differenceCents: 0, outcome: "EQUAL" });
  });

  it("compares against a no-fee baseline of $0 when no alternative is given", () => {
    expect(compareNetValue(-8_500)).toEqual({
      differenceCents: -8_500,
      outcome: "ALTERNATIVE_HIGHER",
    });
  });
});

describe("describeComparison — neutral wording (AC4)", () => {
  const cases = [
    compareNetValue(14_500, 9_000),
    compareNetValue(-8_500),
    compareNetValue(3_000, 3_000),
  ];

  it.each(cases)("labels the result as an estimate and avoids advice (%o)", (comparison) => {
    const text = describeComparison(comparison);
    expect(text).toMatch(/estimate/i);
    expect(text).not.toMatch(/\b(should|must|recommend|advise|cancel it|keep it)\b/i);
  });

  it("states the difference in dollars", () => {
    expect(describeComparison(compareNetValue(14_500, 9_000))).toContain("$55.00");
    expect(describeComparison(compareNetValue(-8_500))).toContain("$85.00");
  });

  it("describes equal estimates without favouring either option", () => {
    expect(describeComparison(compareNetValue(3_000, 3_000))).toMatch(/same/i);
  });
});
