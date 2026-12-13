import { describe, expect, it } from "vitest";
import { parseAnnualFeeQuery } from "./parse-annual-fee-query";

/**
 * `/annual-fee` reads its inputs from the query string (a server-side GET form).
 * Every value arrives as an untrusted string or string[] (A03): this parser checks shape only.
 * Bounds (≤ $1,000,000, non-negative) stay in `annualNetValue`.
 */
const VALID = {
  card: "cw-dining-plus",
  spendDining: "4000",
  spendGroceries: "6000.50",
  spendTravel: "",
  spendOther: "12000",
  benefit1: "100",
  benefit2: "",
  benefit3: "49.99",
};

describe("parseAnnualFeeQuery: valid input", () => {
  it("turns the query into a card id, spend per category and the entered benefit values", () => {
    expect(parseAnnualFeeQuery(VALID)).toEqual({
      ok: true,
      cardId: "cw-dining-plus",
      annualSpendByCategory: { dining: 4000, groceries: 6000.5, travel: 0, other: 12000 },
      usedBenefitValues: [100, 49.99],
    });
  });

  it("treats missing or blank spend fields as $0 and missing benefits as none entered", () => {
    expect(parseAnnualFeeQuery({ card: "cw-flat-two" })).toEqual({
      ok: true,
      cardId: "cw-flat-two",
      annualSpendByCategory: { dining: 0, groceries: 0, travel: 0, other: 0 },
      usedBenefitValues: [],
    });
  });

  it("trims whitespace around the card id and amounts", () => {
    const parsed = parseAnnualFeeQuery({ card: "  cw-flat-two ", spendOther: " 250 " });
    expect(parsed).toMatchObject({ ok: true, cardId: "cw-flat-two" });
    expect(parsed.ok && parsed.annualSpendByCategory.other).toBe(250);
  });

  it("ignores parameters it does not know", () => {
    expect(parseAnnualFeeQuery({ ...VALID, role: "ADMIN", userId: "someone-else" })).toEqual(
      parseAnnualFeeQuery(VALID),
    );
  });
});

describe("parseAnnualFeeQuery: card id", () => {
  it.each([undefined, "", "   "])("rejects a missing or blank card (%j)", (card) => {
    expect(parseAnnualFeeQuery({ ...VALID, card })).toEqual({ ok: false, error: "INVALID_CARD" });
  });

  it("rejects a repeated card parameter", () => {
    expect(parseAnnualFeeQuery({ ...VALID, card: ["cw-dining-plus", "cw-flat-two"] })).toEqual({
      ok: false,
      error: "INVALID_CARD",
    });
  });
});

describe("parseAnnualFeeQuery: spend values (AC3)", () => {
  it.each(["-50", "abc", "1e3", "0x10", "12.345", "NaN", "Infinity"])(
    "rejects a non-plain or negative spend amount (%s)",
    (value) => {
      expect(parseAnnualFeeQuery({ ...VALID, spendDining: value })).toEqual({
        ok: false,
        error: "INVALID_SPEND",
      });
    },
  );

  it("rejects a repeated spend parameter", () => {
    expect(parseAnnualFeeQuery({ ...VALID, spendTravel: ["1", "2"] })).toEqual({
      ok: false,
      error: "INVALID_SPEND",
    });
  });

  it("accepts an explicit $0 spend", () => {
    const parsed = parseAnnualFeeQuery({ ...VALID, spendDining: "0" });
    expect(parsed.ok && parsed.annualSpendByCategory.dining).toBe(0);
  });
});

describe("parseAnnualFeeQuery: benefit values (AC2, AC3)", () => {
  it.each(["-10", "ten", "1e2", "5.555"])("rejects an invalid benefit value (%s)", (value) => {
    expect(parseAnnualFeeQuery({ ...VALID, benefit2: value })).toEqual({
      ok: false,
      error: "INVALID_BENEFIT",
    });
  });

  it("rejects a repeated benefit parameter", () => {
    expect(parseAnnualFeeQuery({ ...VALID, benefit1: ["10", "20"] })).toEqual({
      ok: false,
      error: "INVALID_BENEFIT",
    });
  });

  it("counts a $0 benefit the user typed, but not a blank field", () => {
    const parsed = parseAnnualFeeQuery({ card: "cw-flat-two", benefit1: "0", benefit2: " " });
    expect(parsed.ok && parsed.usedBenefitValues).toEqual([0]);
  });

  it("reads only the three benefit fields, in order", () => {
    const parsed = parseAnnualFeeQuery({
      card: "cw-flat-two",
      benefit3: "3",
      benefit1: "1",
      benefit4: "4",
    });
    expect(parsed.ok && parsed.usedBenefitValues).toEqual([1, 3]);
  });
});
