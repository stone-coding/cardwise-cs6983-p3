import { describe, expect, it } from "vitest";
import type { CatalogCard } from "@/lib/catalog/types";
import { analyzeCatalogCard } from "./analyze-catalog-card";

/** Catalog cards as `getCatalogCards()` returns them: annual fee in integer cents. */
const DINING_PLUS: CatalogCard = {
  id: "cw-dining-plus",
  name: "Dining Plus",
  rates: { dining: 4, other: 1 },
  issuer: "CardWise Demo Bank",
  annualFeeCents: 9500,
  welcomeBonus: null,
  benefits: [],
  asOfDate: "2026-12-01",
};
const FLAT_TWO: CatalogCard = {
  ...DINING_PLUS,
  id: "cw-flat-two",
  name: "Flat Two",
  rates: { other: 2 },
  annualFeeCents: 0,
};
const CATALOG = [DINING_PLUS, FLAT_TWO];
const NO_SPEND = { dining: 0, groceries: 0, travel: 0, other: 0 };

describe("analyzeCatalogCard", () => {
  it("uses the catalog card's rates and annual fee in cents", () => {
    // $4,000 dining at 4% = $160; $1,000 other at 1% = $10; benefits $50; fee $95 → net $125.
    const result = analyzeCatalogCard(CATALOG, {
      cardId: "cw-dining-plus",
      annualSpendByCategory: { ...NO_SPEND, dining: 4000, other: 1000 },
      usedBenefitValues: [50],
    });
    expect(result).toEqual({
      ok: true,
      cardName: "Dining Plus",
      rewardsCents: 17000,
      benefitsCents: 5000,
      annualFeeCents: 9500,
      netValueCents: 12500,
      comparison: { differenceCents: 12500, outcome: "KEEP_HIGHER" },
      description:
        "Estimate: keeping this card returns about $125.00 more per year than the alternative, based on the values you entered.",
    });
  });

  it("reports a negative net value without rounding it away", () => {
    const result = analyzeCatalogCard(CATALOG, {
      cardId: "cw-dining-plus",
      annualSpendByCategory: NO_SPEND,
      usedBenefitValues: [],
    });
    expect(result).toMatchObject({
      ok: true,
      netValueCents: -9500,
      comparison: { differenceCents: -9500, outcome: "ALTERNATIVE_HIGHER" },
    });
  });

  it("reports exactly zero for a no-fee card with no spend", () => {
    const result = analyzeCatalogCard(CATALOG, {
      cardId: "cw-flat-two",
      annualSpendByCategory: NO_SPEND,
      usedBenefitValues: [],
    });
    expect(result).toMatchObject({
      ok: true,
      netValueCents: 0,
      comparison: { differenceCents: 0, outcome: "EQUAL" },
    });
  });

  it("rejects a card id that is not in the catalog (exact match only)", () => {
    for (const cardId of ["cw-unknown", "CW-DINING-PLUS", "cw-dining-plus "]) {
      expect(
        analyzeCatalogCard(CATALOG, {
          cardId,
          annualSpendByCategory: NO_SPEND,
          usedBenefitValues: [],
        }),
      ).toEqual({ ok: false, error: "UNKNOWN_CARD" });
    }
  });

  it("passes the calculator's validation errors through unchanged", () => {
    expect(
      analyzeCatalogCard(CATALOG, {
        cardId: "cw-flat-two",
        annualSpendByCategory: { ...NO_SPEND, travel: 1_000_001 },
        usedBenefitValues: [],
      }),
    ).toEqual({ ok: false, error: "INVALID_SPEND" });
    expect(
      analyzeCatalogCard(CATALOG, {
        cardId: "cw-flat-two",
        annualSpendByCategory: NO_SPEND,
        usedBenefitValues: [2_000_000],
      }),
    ).toEqual({ ok: false, error: "INVALID_BENEFIT" });
  });
});
