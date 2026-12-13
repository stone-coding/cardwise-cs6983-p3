import type { CatalogCard } from "@/lib/catalog/types";
import { rateFor } from "@/lib/rewards/optimizer";
import { SPEND_CATEGORIES } from "@/lib/rewards/types";
import {
  MAX_COMPARE_CARDS,
  MIN_COMPARE_CARDS,
  type ComparisonResult,
  type ComparisonRow,
} from "./types";

function buildRows(cards: CatalogCard[]): ComparisonRow[] {
  return [
    {
      key: "annualFee",
      cells: cards.map((card) => ({ cardId: card.id, value: card.annualFeeCents })),
    },
    ...SPEND_CATEGORIES.map((category): ComparisonRow => ({
      key: `rate:${category}`,
      category,
      cells: cards.map((card) => ({
        cardId: card.id,
        value: { percent: rateFor(card, category), isBase: card.rates[category] === undefined },
      })),
    })),
    {
      key: "welcomeBonus",
      cells: cards.map((card) => ({ cardId: card.id, value: card.welcomeBonus })),
    },
    {
      key: "benefits",
      cells: cards.map((card) => ({
        cardId: card.id,
        value: card.benefits.length > 0 ? card.benefits : null,
      })),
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
