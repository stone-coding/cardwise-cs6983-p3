import { MAX_COMPARE_CARDS } from "./types";

/** One more than allowed, so compareCards still sees and rejects an over-long selection. */
const MAX_PARSED_IDS = MAX_COMPARE_CARDS + 1;

/**
 * Reads the `cards` search param into trimmed, non-empty ids.
 * Validation against the catalog is left to `compareCards`.
 */
export function parseCardIds(param: string | string[] | undefined): string[] {
  const values = param === undefined ? [] : Array.isArray(param) ? param : [param];
  const ids: string[] = [];
  for (const value of values) {
    const id = value.trim();
    if (id !== "") ids.push(id);
    if (ids.length === MAX_PARSED_IDS) break;
  }
  return ids;
}
