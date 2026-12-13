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
  const byName = [...cards].sort((a, b) => a.name.localeCompare(b.name));

  const lowestFee = Math.min(...cards.map((card) => card.annualFeeCents));
  const feeBest = byName.filter((card) => card.annualFeeCents === lowestFee).map((c) => c.id);

  return [
    {
      key: "annualFee",
      cells: cards.map((card) => ({ cardId: card.id, value: card.annualFeeCents })),
      bestCardIds: feeBest,
    },
    ...SPEND_CATEGORIES.map((category): ComparisonRow => {
      const highestRate = Math.max(...cards.map((card) => rateFor(card, category)));
      return {
        key: `rate:${category}`,
        category,
        cells: cards.map((card) => ({
          cardId: card.id,
          value: { percent: rateFor(card, category), isBase: card.rates[category] === undefined },
        })),
        bestCardIds: byName
          .filter((card) => rateFor(card, category) === highestRate)
          .map((c) => c.id),
      };
    }),
    {
      key: "welcomeBonus",
      cells: cards.map((card) => ({ cardId: card.id, value: card.welcomeBonus })),
      bestCardIds: [],
    },
    {
      key: "benefits",
      cells: cards.map((card) => ({
        cardId: card.id,
        value: card.benefits.length > 0 ? card.benefits : null,
      })),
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
