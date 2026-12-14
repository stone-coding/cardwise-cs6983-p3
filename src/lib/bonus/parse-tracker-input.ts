import { toCents, toNonNegativeCents } from "@/lib/money";
import { parseAmount } from "@/lib/rewards/parse-amount";
import { addYearsUtc, parseIsoDate } from "./dates";
import { MAX_DEADLINE_YEARS, MAX_LABEL_LENGTH } from "./limits";
import type { ParsedSpent, ParsedTrackerInput, TrackerInputError } from "./types";

const CONTROL_CHARS = /\p{Cc}/u;
/** Bidi embedding/override/isolate controls (U+202A-E, U+2066-9); ZWJ in emoji stays allowed. */
const BIDI_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/u;
/** 13-19 digits, optionally separated by single spaces or dashes: looks like a card number (A04). */
const CARD_NUMBER_LIKE = /\d(?:[ -]?\d){12,18}/;
/** Catalog ids are short kebab-case strings (`cw-dining-plus`); anything else is never looked up. */
const CARD_ID = /^[a-z0-9-]{1,64}$/;

const fail = (error: TrackerInputError) => ({ ok: false, error }) as const;

/** An optional form field that was left out or left blank. */
function isMissing(raw: unknown): boolean {
  return raw === undefined || (typeof raw === "string" && raw.trim() === "");
}

function parseLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const label = raw.trim();
  const length = [...label].length; // code points, so an emoji counts once
  if (length === 0 || length > MAX_LABEL_LENGTH) return null;
  if (CONTROL_CHARS.test(label) || BIDI_CONTROLS.test(label) || CARD_NUMBER_LIKE.test(label)) {
    return null;
  }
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
  const card = typeof cardId === "string" ? cardId.trim() : cardId;
  if (!isMissing(card) && (typeof card !== "string" || !CARD_ID.test(card))) {
    return fail("UNKNOWN_CARD");
  }
  return {
    ok: true,
    input: {
      label,
      targetSpendCents,
      spentCents,
      deadline,
      cardId: typeof card === "string" && card !== "" ? card : null,
    },
  };
}

/** A new spent total for an existing tracker. Empty input is rejected, never a silent reset to $0. */
export function parseSpentInput(raw: unknown): ParsedSpent {
  const spentCents = parseCents(raw, toNonNegativeCents);
  return spentCents === null ? { ok: false, error: "INVALID_SPENT" } : { ok: true, spentCents };
}
