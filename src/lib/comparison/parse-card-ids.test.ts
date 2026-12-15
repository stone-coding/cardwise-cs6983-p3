import { describe, expect, it } from "vitest";
import { parseCardIds } from "@/lib/comparison/parse-card-ids";

describe("parseCardIds — reads the ?cards= search param (A03)", () => {
  it("returns no ids when the param is absent", () => {
    expect(parseCardIds(undefined)).toEqual([]);
  });

  it("wraps a single value in an array", () => {
    expect(parseCardIds("cw-dining-plus")).toEqual(["cw-dining-plus"]);
  });

  it("keeps repeated values in order", () => {
    expect(parseCardIds(["cw-grocery-saver", "cw-dining-plus"])).toEqual([
      "cw-grocery-saver",
      "cw-dining-plus",
    ]);
  });

  it("drops an empty value from the optional third select", () => {
    expect(parseCardIds(["cw-dining-plus", "cw-flat-two", ""])).toEqual([
      "cw-dining-plus",
      "cw-flat-two",
    ]);
  });

  it("trims whitespace and drops whitespace-only values", () => {
    expect(parseCardIds([" cw-dining-plus ", "   ", "cw-flat-two"])).toEqual([
      "cw-dining-plus",
      "cw-flat-two",
    ]);
  });

  it("keeps duplicates so compareCards can report them", () => {
    expect(parseCardIds(["cw-flat-two", "cw-flat-two"])).toEqual(["cw-flat-two", "cw-flat-two"]);
  });

  it("keeps at most 4 ids, enough to trigger TOO_MANY_CARDS without a huge array", () => {
    const many = Array.from({ length: 1000 }, (_v, i) => `card-${i}`);
    expect(parseCardIds(many)).toEqual(["card-0", "card-1", "card-2", "card-3"]);
  });
});
