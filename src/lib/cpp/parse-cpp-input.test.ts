import { describe, expect, it } from "vitest";
import { parseCppInput } from "@/lib/cpp/parse-cpp-input";

const VALID = { cashPrice: "500", taxesFees: "50", pointsRequired: "30000", baselineCpp: "1.5" };

/** Shapes every numeric field rejects (A03: no exponent, hex, signs or partial decimals). */
const BAD_SHAPES: [string, string][] = [
  ["letters", "abc"],
  ["an exponent", "1e3"],
  ["hex", "0x10"],
  ["a minus sign", "-5"],
  ["a plus sign", "+5"],
  ["a leading dot", ".5"],
  ["a trailing dot", "5."],
  ["a digit then letters", "5abc"],
  ["an inner space", "5 0"],
];

describe("parseCppInput — valid input", () => {
  it("parses all four fields into numbers", () => {
    expect(parseCppInput(VALID)).toEqual({
      ok: true,
      input: { cashPrice: 500, taxesFees: 50, pointsRequired: 30000, baselineCpp: 1.5 },
    });
  });

  it("accepts up to 2 decimal places on cash, fees and baseline", () => {
    expect(
      parseCppInput({
        cashPrice: "499.99",
        taxesFees: "5.6",
        pointsRequired: "1",
        baselineCpp: "0.01",
      }),
    ).toEqual({
      ok: true,
      input: { cashPrice: 499.99, taxesFees: 5.6, pointsRequired: 1, baselineCpp: 0.01 },
    });
  });

  it("trims surrounding whitespace", () => {
    expect(
      parseCppInput({
        cashPrice: " 500 ",
        taxesFees: "\t50\n",
        pointsRequired: " 30000 ",
        baselineCpp: " 1.5 ",
      }),
    ).toEqual({
      ok: true,
      input: { cashPrice: 500, taxesFees: 50, pointsRequired: 30000, baselineCpp: 1.5 },
    });
  });

  it.each([
    ["empty", ""],
    ["whitespace only", "   "],
    ["missing", undefined],
  ])("treats %s taxesFees as 0", (_label, taxesFees) => {
    const result = parseCppInput({ ...VALID, taxesFees });
    expect(result).toEqual({
      ok: true,
      input: { cashPrice: 500, taxesFees: 0, pointsRequired: 30000, baselineCpp: 1.5 },
    });
  });

  it.each([
    ["empty", ""],
    ["whitespace only", "   "],
    ["missing", undefined],
  ])("omits %s baselineCpp", (_label, baselineCpp) => {
    const result = parseCppInput({ ...VALID, baselineCpp });
    expect(result.ok && "baselineCpp" in result.input).toBe(false);
    expect(result).toEqual({
      ok: true,
      input: { cashPrice: 500, taxesFees: 50, pointsRequired: 30000 },
    });
  });

  it("passes zero cash and zero points through, leaving bounds to calculateCpp", () => {
    expect(parseCppInput({ cashPrice: "0", pointsRequired: "0" })).toEqual({
      ok: true,
      input: { cashPrice: 0, taxesFees: 0, pointsRequired: 0 },
    });
  });

  it("ignores extra parameters", () => {
    const query = { ...VALID, admin: "true", cardNumber: "4111" };
    expect(parseCppInput(query)).toEqual(parseCppInput(VALID));
  });
});

describe("parseCppInput — invalid input", () => {
  it.each<[string, string | string[] | undefined]>([
    ...BAD_SHAPES,
    ["3 decimal places", "500.001"],
    ["a comma", "1,000"],
    ["a dollar sign", "$500"],
    ["empty", ""],
    ["missing", undefined],
    ["a repeated parameter", ["500", "600"]],
  ])("rejects cashPrice = %s with INVALID_CASH_PRICE", (_label, cashPrice) => {
    expect(parseCppInput({ ...VALID, cashPrice })).toEqual({
      ok: false,
      error: "INVALID_CASH_PRICE",
    });
  });

  it.each<[string, string | string[]]>([
    ...BAD_SHAPES,
    ["3 decimal places", "5.001"],
    ["a repeated parameter", ["5", "6"]],
  ])("rejects taxesFees = %s with INVALID_FEES", (_label, taxesFees) => {
    expect(parseCppInput({ ...VALID, taxesFees })).toEqual({ ok: false, error: "INVALID_FEES" });
  });

  it.each<[string, string | string[] | undefined]>([
    ...BAD_SHAPES,
    ["a comma", "30,000"],
    ["a decimal", "30000.5"],
    ["a trailing .0", "30000.0"],
    ["empty", ""],
    ["missing", undefined],
    ["a repeated parameter", ["30000", "40000"]],
  ])("rejects pointsRequired = %s with INVALID_POINTS", (_label, pointsRequired) => {
    expect(parseCppInput({ ...VALID, pointsRequired })).toEqual({
      ok: false,
      error: "INVALID_POINTS",
    });
  });

  it.each<[string, string | string[]]>([
    ...BAD_SHAPES,
    ["3 decimal places", "1.234"],
    ["a cent sign", "1.5¢"],
    ["a repeated parameter", ["1.5", "2"]],
  ])("rejects baselineCpp = %s with INVALID_BASELINE", (_label, baselineCpp) => {
    expect(parseCppInput({ ...VALID, baselineCpp })).toEqual({
      ok: false,
      error: "INVALID_BASELINE",
    });
  });
});

describe("parseCppInput — error order (cash → fees → points → baseline)", () => {
  it("reports cash first when every field is invalid", () => {
    expect(
      parseCppInput({ cashPrice: "x", taxesFees: "x", pointsRequired: "x", baselineCpp: "x" }),
    ).toEqual({ ok: false, error: "INVALID_CASH_PRICE" });
  });

  it("reports fees before points and baseline", () => {
    expect(
      parseCppInput({ ...VALID, taxesFees: "x", pointsRequired: "x", baselineCpp: "x" }),
    ).toEqual({ ok: false, error: "INVALID_FEES" });
  });

  it("reports points before baseline", () => {
    expect(parseCppInput({ ...VALID, pointsRequired: "x", baselineCpp: "x" })).toEqual({
      ok: false,
      error: "INVALID_POINTS",
    });
  });

  it("returns an error for an empty query", () => {
    expect(parseCppInput({})).toEqual({ ok: false, error: "INVALID_CASH_PRICE" });
  });
});
