import type { CatalogCard } from "@/lib/catalog/types";
import { rateFor } from "@/lib/rewards/optimizer";
import { SPEND_CATEGORIES } from "@/lib/rewards/types";
import {
  MAX_COMPARE_CARDS,
  MIN_COMPARE_CARDS,
  type ComparisonCell,
  type ComparisonResult,
  type ComparisonRow,
} from "./types";

type Better = "lowest" | "highest";

/**
 * Ids of every cell with the best score (ties included), sorted by card name
 * so the result never depends on the order cards were chosen.
 */
function bestBy<T>(
  cells: ComparisonCell<T>[],
  score: (value: T) => number,
  better: Better,
  nameOf: (cardId: string) => string,
): string[] {
  const scores = cells.map((cell) => score(cell.value));
  const target = better === "lowest" ? Math.min(...scores) : Math.max(...scores);
  return cells
    .filter((_cell, i) => scores[i] === target)
    .map((cell) => cell.cardId)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

function cellsFor<T>(cards: CatalogCard[], valueOf: (card: CatalogCard) => T): ComparisonCell<T>[] {
  return cards.map((card) => ({ cardId: card.id, value: valueOf(card) }));
}

function buildRows(cards: CatalogCard[]): ComparisonRow[] {
  const names = new Map(cards.map((card) => [card.id, card.name]));
  const nameOf = (cardId: string) => names.get(cardId) ?? cardId;

  const feeCells = cellsFor(cards, (card) => card.annualFeeCents);
  const rateRows = SPEND_CATEGORIES.map((category): ComparisonRow => {
    const cells = cellsFor(cards, (card) => ({
      percent: rateFor(card, category),
      isBase: card.rates[category] === undefined,
    }));
    return {
      key: `rate:${category}`,
      category,
      cells,
      bestCardIds: bestBy(cells, (rate) => rate.percent, "highest", nameOf),
    };
  });

  return [
    {
      key: "annualFee",
      cells: feeCells,
      bestCardIds: bestBy(feeCells, (cents) => cents, "lowest", nameOf),
    },
    ...rateRows,
    // Free-text rows cannot be ranked fairly, so they never have a best value.
    { key: "welcomeBonus", cells: cellsFor(cards, (card) => card.welcomeBonus), bestCardIds: [] },
    {
      key: "benefits",
      cells: cellsFor(cards, (card) => (card.benefits.length > 0 ? card.benefits : null)),
      bestCardIds: [],
    },
  ];
}

/**
 * Compares 2–3 distinct catalog cards, in the order chosen.
 * Checks the count first, then duplicates, then the catalog allowlist.
 */
export function compareCards(ids: readonly string[], catalog: CatalogCard[]): ComparisonResult {
  if (ids.length < MIN_COMPARE_CARDS) return { ok: false, error: "TOO_FEW_CARDS" };
  if (ids.length > MAX_COMPARE_CARDS) return { ok: false, error: "TOO_MANY_CARDS" };
  if (new Set(ids).size !== ids.length) return { ok: false, error: "DUPLICATE_CARD" };

  const catalogById = new Map(catalog.map((card) => [card.id, card]));
  const cards: CatalogCard[] = [];
  for (const id of ids) {
    const card = catalogById.get(id);
    if (!card) return { ok: false, error: "UNKNOWN_CARD" };
    cards.push(card);
  }
  return { ok: true, cards, rows: buildRows(cards) };
}
