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
