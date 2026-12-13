import { toCents, toNonNegativeCents } from "@/lib/money";
import { parseAmount } from "@/lib/rewards/parse-amount";
import { addYearsUtc, parseIsoDate } from "./dates";
import type { ParsedSpent, ParsedTrackerInput, TrackerInputError } from "./types";

export const MAX_LABEL_LENGTH = 60;
export const MAX_DEADLINE_YEARS = 2;

const CONTROL_CHARS = /\p{Cc}/u;

const fail = (error: TrackerInputError) => ({ ok: false, error }) as const;

/** An optional form field that was left out or left blank. */
function isMissing(raw: unknown): boolean {
  return raw === undefined || (typeof raw === "string" && raw.trim() === "");
}

function parseLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const label = raw.trim();
  const length = [...label].length; // code points, so an emoji counts once
  if (length === 0 || length > MAX_LABEL_LENGTH || CONTROL_CHARS.test(label)) return null;
  return label;
}

/** Dollars as a strict decimal string (A03), converted once to cents with the given bound. */
function parseCents(raw: unknown, toBoundedCents: (dollars: number) => number | null) {
  if (typeof raw !== "string") return null;
  const dollars = parseAmount(raw);
  return dollars === null ? null : toBoundedCents(dollars);
}

/**
 * Validates the raw create-tracker form on the server. Errors come in a fixed order:
 * label, target, spent, deadline, card. The catalog allowlist for `cardId` is checked by the
 * repository. Any other field (for example a client-supplied user id) is ignored.
 */
export function parseTrackerInput(raw: Record<string, unknown>, today: string): ParsedTrackerInput {
  const label = parseLabel(raw.label);
  if (label === null) return fail("INVALID_LABEL");

  const targetSpendCents = parseCents(raw.targetSpend, toCents);
  if (targetSpendCents === null) return fail("INVALID_TARGET");

  const spentCents = isMissing(raw.spent) ? 0 : parseCents(raw.spent, toNonNegativeCents);
  if (spentCents === null) return fail("INVALID_SPENT");

  const deadline = parseIsoDate(raw.deadline);
  if (deadline === null) return fail("INVALID_DEADLINE");
  // ISO dates compare correctly as strings.
  if (deadline < today) return fail("DEADLINE_IN_PAST");
  if (deadline > addYearsUtc(today, MAX_DEADLINE_YEARS)) return fail("DEADLINE_TOO_FAR");

  const { cardId } = raw;
  if (!isMissing(cardId) && typeof cardId !== "string") return fail("UNKNOWN_CARD");
  return {
    ok: true,
    input: {
      label,
      targetSpendCents,
      spentCents,
      deadline,
      cardId: typeof cardId === "string" && !isMissing(cardId) ? cardId.trim() : null,
    },
  };
}

/** A new spent total for an existing tracker. Empty input is rejected, never a silent reset to $0. */
export function parseSpentInput(raw: unknown): ParsedSpent {
  const spentCents = parseCents(raw, toNonNegativeCents);
  return spentCents === null ? { ok: false, error: "INVALID_SPENT" } : { ok: true, spentCents };
}
