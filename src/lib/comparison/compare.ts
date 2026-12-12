import type { CatalogCard } from "@/lib/catalog/types";
import { MAX_COMPARE_CARDS, MIN_COMPARE_CARDS, type ComparisonResult } from "./types";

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
  return { ok: true, cards };
}
