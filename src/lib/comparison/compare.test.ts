import { describe, expect, it } from "vitest";
import { compareCards } from "@/lib/comparison/compare";
import type { CatalogCard } from "@/lib/catalog/types";

const AS_OF = "2026-12-06";
const ISSUER = "Illustrative (fictional)";

/** Test-owned copy of four seed cards, so admin edits to the real catalog never break these tests. */
const CATALOG: CatalogCard[] = [
  {
    id: "cw-dining-plus",
    name: "Dining Plus",
    rates: { dining: 4, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 9500,
    welcomeBonus: "20,000 points after $1,000 spend in 3 months",
    benefits: ["No foreign transaction fees"],
    asOfDate: AS_OF,
  },
  {
    id: "cw-grocery-saver",
    name: "Grocery Saver",
    rates: { groceries: 3, dining: 2, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: "$150 after $500 spend in 3 months",
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-flat-two",
    name: "Flat Two",
    rates: { other: 2 },
    issuer: ISSUER,
    annualFeeCents: 0,
    welcomeBonus: null,
    benefits: [],
    asOfDate: AS_OF,
  },
  {
    id: "cw-travel-elite",
    name: "Travel Elite",
    rates: { travel: 5, dining: 3, other: 1 },
    issuer: ISSUER,
    annualFeeCents: 39500,
    welcomeBonus: "75,000 points after $4,000 spend in 3 months",
    benefits: ["$200 annual travel credit", "Airport lounge access", "No foreign transaction fees"],
    asOfDate: AS_OF,
  },
];

const DP = "cw-dining-plus";
const GS = "cw-grocery-saver";
const F2 = "cw-flat-two";
const TE = "cw-travel-elite";

function okResult(ids: string[], catalog: CatalogCard[] = CATALOG) {
  const result = compareCards(ids, catalog);
  if (!result.ok) throw new Error(`expected ok result, got ${result.error}`);
  return result;
}

/** The cells of one row as `[cardId, value]` pairs, in column order. */
function cellsOf(ids: string[], key: string) {
  const row = okResult(ids).rows.find((r) => r.key === key);
  if (!row) throw new Error(`row ${key} missing`);
  return row.cells.map((c) => [c.cardId, c.value]);
}

describe("compareCards — accepts 2–3 distinct catalog cards (AC1)", () => {
  it("accepts two cards and keeps the chosen column order", () => {
    const result = okResult([GS, DP]);
    expect(result.cards.map((c) => c.id)).toEqual([GS, DP]);
  });

  it("accepts three cards and keeps the chosen column order", () => {
    const result = okResult([DP, GS, F2]);
    expect(result.cards.map((c) => c.id)).toEqual([DP, GS, F2]);
  });

  it("returns the full catalog details for each chosen card", () => {
    const result = okResult([F2, TE]);
    expect(result.cards).toEqual([CATALOG[2], CATALOG[3]]);
  });
});

describe("compareCards — rejects invalid selections (AC1)", () => {
  it.each([
    ["no cards", []],
    ["one card", [DP]],
  ])("rejects %s with TOO_FEW_CARDS", (_label, ids) => {
    expect(compareCards(ids, CATALOG)).toEqual({ ok: false, error: "TOO_FEW_CARDS" });
  });

  it.each([
    ["four distinct cards", [DP, GS, F2, TE]],
    ["four copies of one card (count is checked before duplicates)", [DP, DP, DP, DP]],
  ])("rejects %s with TOO_MANY_CARDS", (_label, ids) => {
    expect(compareCards(ids, CATALOG)).toEqual({ ok: false, error: "TOO_MANY_CARDS" });
  });

  it.each([
    ["a duplicated pair", [DP, DP]],
    ["a duplicate among three", [DP, GS, DP]],
    ["a duplicate alongside an unknown id (duplicates are checked first)", [DP, DP, "nope"]],
  ])("rejects %s with DUPLICATE_CARD", (_label, ids) => {
    expect(compareCards(ids, CATALOG)).toEqual({ ok: false, error: "DUPLICATE_CARD" });
  });

  it.each([
    ["an id not in the catalog", [DP, "not-a-card"]],
    ["an empty-string id", [DP, ""]],
    ["a wrong-case id (the allowlist is exact)", ["CW-DINING-PLUS", GS]],
  ])("rejects %s with UNKNOWN_CARD", (_label, ids) => {
    expect(compareCards(ids, CATALOG)).toEqual({ ok: false, error: "UNKNOWN_CARD" });
  });

  it("rejects every id when the catalog is empty", () => {
    expect(compareCards([DP, GS], [])).toEqual({ ok: false, error: "UNKNOWN_CARD" });
  });
});

describe("compareCards — attribute rows (AC2)", () => {
  it("lists the rows in a fixed order", () => {
    expect(okResult([DP, GS]).rows.map((r) => r.key)).toEqual([
      "annualFee",
      "rate:dining",
      "rate:groceries",
      "rate:travel",
      "rate:other",
      "welcomeBonus",
      "benefits",
    ]);
  });

  it("orders every row's cells by the chosen columns", () => {
    for (const row of okResult([GS, DP]).rows) {
      expect(row.cells.map((c) => c.cardId)).toEqual([GS, DP]);
    }
  });

  it("reports annual fees in exact integer cents", () => {
    expect(cellsOf([DP, GS, TE], "annualFee")).toEqual([
      [DP, 9500],
      [GS, 0],
      [TE, 39500],
    ]);
  });

  it("reports an explicit category rate as not base", () => {
    expect(cellsOf([GS, DP], "rate:groceries")[0]).toEqual([GS, { percent: 3, isBase: false }]);
  });

  it("shows the card's 'other' rate, marked base, for a category it does not list", () => {
    expect(cellsOf([F2, DP], "rate:dining")[0]).toEqual([F2, { percent: 2, isBase: true }]);
    expect(cellsOf([F2, DP], "rate:travel")[1]).toEqual([DP, { percent: 1, isBase: true }]);
  });

  it("never marks the 'other' row itself as base", () => {
    expect(cellsOf([F2, DP], "rate:other")).toEqual([
      [F2, { percent: 2, isBase: false }],
      [DP, { percent: 1, isBase: false }],
    ]);
  });
});

describe("compareCards — missing data is Not listed, not 0 or blank (AC2)", () => {
  it("treats a $0 annual fee as a listed value, not missing", () => {
    expect(cellsOf([GS, F2], "annualFee")).toEqual([
      [GS, 0],
      [F2, 0],
    ]);
  });

  it("reports a null welcome bonus as Not listed (null) and keeps listed text exactly", () => {
    expect(cellsOf([F2, DP], "welcomeBonus")).toEqual([
      [F2, null],
      [DP, "20,000 points after $1,000 spend in 3 months"],
    ]);
  });

  it("reports empty benefits as Not listed (null) and keeps listed items in catalog order", () => {
    expect(cellsOf([GS, F2, TE], "benefits")).toEqual([
      [GS, null],
      [F2, null],
      [TE, ["$200 annual travel credit", "Airport lounge access", "No foreign transaction fees"]],
    ]);
  });
});
