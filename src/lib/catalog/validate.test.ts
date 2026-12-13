import { describe, expect, it } from "vitest";
import { MAX_BENEFITS, parseCatalogCardInput } from "./validate";

/**
 * Admin catalog editor input (#22). Every field arrives as an untrusted form value (A03).
 * Money becomes integer cents; rates are percentages with up to 2 decimals (stored as basis points).
 */
const VALID = {
  id: "cw-travel-max",
  name: "Travel Max",
  issuer: "Illustrative (fictional)",
  annualFee: "250",
  welcomeBonus: "60,000 points after $4,000 spend in 3 months",
  benefits: "Airport lounge access\n\n  $100 travel credit  \n",
  asOfDate: "2026-12-13",
  rate_dining: "3",
  rate_groceries: "",
  rate_travel: "5.25",
  rate_other: "1",
};

describe("parseCatalogCardInput: valid input", () => {
  it("returns a catalog card with cents, percent rates and trimmed benefits", () => {
    expect(parseCatalogCardInput(VALID)).toEqual({
      ok: true,
      card: {
        id: "cw-travel-max",
        name: "Travel Max",
        issuer: "Illustrative (fictional)",
        annualFeeCents: 25_000,
        welcomeBonus: "60,000 points after $4,000 spend in 3 months",
        benefits: ["Airport lounge access", "$100 travel credit"],
        asOfDate: "2026-12-13",
        rates: { dining: 3, travel: 5.25, other: 1 },
      },
    });
  });

  it("allows a $0 fee, a 0% rate, no bonus and no benefits", () => {
    expect(
      parseCatalogCardInput({
        ...VALID,
        annualFee: "0",
        rate_dining: "0",
        welcomeBonus: "  ",
        benefits: "",
      }),
    ).toMatchObject({
      ok: true,
      card: { annualFeeCents: 0, welcomeBonus: null, benefits: [], rates: { dining: 0 } },
    });
  });

  it("omits blank category rates so they fall back to the 'other' rate", () => {
    const parsed = parseCatalogCardInput({ ...VALID, rate_dining: "", rate_travel: "" });
    expect(parsed.ok && parsed.card.rates).toEqual({ other: 1 });
  });
});

describe("parseCatalogCardInput: rejects invalid input (AC2, A03)", () => {
  it.each(["", "Travel Max", "cw_travel", "-cw", "cw-", "cw--x", "x".repeat(41), "../etc"])(
    "rejects a card id that is not kebab-case (%j)",
    (id) => {
      expect(parseCatalogCardInput({ ...VALID, id })).toEqual({ ok: false, error: "INVALID_ID" });
    },
  );

  it.each(["", "   ", "n".repeat(61)])("rejects a blank or over-long name (%j)", (name) => {
    expect(parseCatalogCardInput({ ...VALID, name })).toEqual({
      ok: false,
      error: "INVALID_NAME",
    });
  });

  it("rejects a blank issuer", () => {
    expect(parseCatalogCardInput({ ...VALID, issuer: " " })).toEqual({
      ok: false,
      error: "INVALID_ISSUER",
    });
  });

  it.each(["-95", "abc", "1e3", "", "95.999", "1000000.01"])(
    "rejects a negative, malformed or too-large annual fee (%j)",
    (annualFee) => {
      expect(parseCatalogCardInput({ ...VALID, annualFee })).toEqual({
        ok: false,
        error: "INVALID_FEE",
      });
    },
  );

  it.each([
    ["rate_dining", "-1"],
    ["rate_travel", "100.01"],
    ["rate_travel", "abc"],
    ["rate_groceries", "2.555"],
    ["rate_other", ""],
    ["rate_other", "-0.5"],
  ])("rejects an invalid rate (%s = %j)", (field, value) => {
    expect(parseCatalogCardInput({ ...VALID, [field]: value })).toEqual({
      ok: false,
      error: "INVALID_RATE",
    });
  });

  it.each(["rate_gas", "rate_", "rate_Dining", "rate___proto__"])(
    "rejects a rate for an unknown category (%s)",
    (field) => {
      expect(parseCatalogCardInput({ ...VALID, [field]: "5" })).toEqual({
        ok: false,
        error: "INVALID_CATEGORY",
      });
    },
  );

  it("rejects an over-long welcome bonus", () => {
    expect(parseCatalogCardInput({ ...VALID, welcomeBonus: "b".repeat(201) })).toEqual({
      ok: false,
      error: "INVALID_BONUS",
    });
  });

  it("rejects too many or over-long benefits", () => {
    const many = Array.from({ length: MAX_BENEFITS + 1 }, (_, i) => `Benefit ${i}`).join("\n");
    expect(parseCatalogCardInput({ ...VALID, benefits: many })).toEqual({
      ok: false,
      error: "INVALID_BENEFITS",
    });
    expect(parseCatalogCardInput({ ...VALID, benefits: "x".repeat(101) })).toEqual({
      ok: false,
      error: "INVALID_BENEFITS",
    });
  });

  it.each(["", "2026-02-30", "2026/12/13", "13-12-2026"])(
    "rejects a missing or impossible as-of date (%j)",
    (asOfDate) => {
      expect(parseCatalogCardInput({ ...VALID, asOfDate })).toEqual({
        ok: false,
        error: "INVALID_DATE",
      });
    },
  );

  it("rejects non-string values such as repeated fields or uploaded files", () => {
    expect(parseCatalogCardInput({ ...VALID, name: ["a", "b"] })).toEqual({
      ok: false,
      error: "INVALID_NAME",
    });
    expect(parseCatalogCardInput({ ...VALID, annualFee: new Blob(["1"]) })).toEqual({
      ok: false,
      error: "INVALID_FEE",
    });
  });
});
