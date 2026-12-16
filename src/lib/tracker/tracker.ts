import { toCents, toNonNegativeCents } from "@/lib/money";
import { parseAmount } from "@/lib/rewards/parse-amount";

/** A tracker becomes DUE_SOON when this many days or fewer are left before its deadline. */
export const DUE_SOON_DAYS = 14;
export const MAX_LABEL_LENGTH = 60;

export type TrackerStatus = "ON_TRACK" | "DUE_SOON" | "OVERDUE" | "COMPLETE";

/** The fields progress depends on. `deadline` is an ISO calendar date (YYYY-MM-DD). */
export type TrackerTarget = { targetSpendCents: number; spentCents: number; deadline: string };

export type TrackerProgress = {
  percent: number;
  remainingCents: number;
  daysRemaining: number;
  daysOverdue: number;
  status: TrackerStatus;
};

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Days since the epoch for a valid ISO calendar date, or null. UTC, so DST never shifts it. */
function dayNumber(date: string): number | null {
  const match = ISO_DATE.exec(date);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return utc / MS_PER_DAY;
}

/** Progress toward a welcome-bonus target on `today` (an ISO date). Never above 100% or below $0. */
export function trackerProgress(tracker: TrackerTarget, today: string): TrackerProgress {
  const { targetSpendCents, spentCents } = tracker;
  const complete = spentCents >= targetSpendCents;
  const percent = complete ? 100 : Math.floor((spentCents * 100) / targetSpendCents);
  const remainingCents = Math.max(0, targetSpendCents - spentCents);
  const daysLeft = (dayNumber(tracker.deadline) ?? 0) - (dayNumber(today) ?? 0);

  let status: TrackerStatus;
  if (complete) status = "COMPLETE";
  else if (daysLeft < 0) status = "OVERDUE";
  else if (daysLeft <= DUE_SOON_DAYS) status = "DUE_SOON";
  else status = "ON_TRACK";

  return {
    percent,
    remainingCents,
    daysRemaining: Math.max(0, daysLeft),
    daysOverdue: status === "OVERDUE" ? -daysLeft : 0,
    status,
  };
}

export type TrackerInputError =
  "INVALID_LABEL" | "INVALID_TARGET" | "INVALID_SPENT" | "INVALID_DATE";

export type TrackerInput = {
  label: string;
  targetSpendCents: number;
  spentCents: number;
  deadline: string;
};

export type ParsedTrackerInput =
  { ok: true; value: TrackerInput } | { ok: false; error: TrackerInputError };

/** C0/C1 control characters anywhere in the label (trim() only removes them at the ends). */
const CONTROL_CHARS = /\p{Cc}/u;
/**
 * Invisible format characters (Cf: bidi controls and marks, zero-width spaces, BOM, soft hyphen)
 * and the U+2028/2029 line separators. U+200D stays allowed for emoji sequences; emoji variation
 * selectors (U+FE0E/F) are Mn, not Cf, so they pass too.
 */
const FORMAT_CHARS = /(?!\u200D)[\p{Cf}\u2028\u2029]/u;
/** Letters end a digit sequence; anything else between digits counts as a separator. */
const LETTERS = /\p{L}+/u;

function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2;
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * True if the label holds something that looks like a card number (A04): any contiguous sequence
 * of digit groups, with whatever separators between them, that joins to 13-19 digits passing the
 * Luhn check. NFKC first turns full-width digits and no-break spaces into ASCII.
 */
function containsCardNumber(label: string): boolean {
  for (const segment of label.normalize("NFKC").split(LETTERS)) {
    const groups = segment.match(/\d+/g) ?? [];
    for (let start = 0; start < groups.length; start++) {
      let digits = "";
      for (const group of groups.slice(start)) {
        digits += group;
        if (digits.length > 19) break;
        if (digits.length >= 13 && passesLuhn(digits)) return true;
      }
    }
  }
  return false;
}

/** Anything a form or query can deliver (string, string[], File, null, undefined); only strings pass. */
type RawField = unknown;

export type RawTrackerInput = {
  label: RawField;
  targetSpend: RawField;
  spent: RawField;
  deadline: RawField;
};

/** A plain-decimal string converted to cents by `convert`; null if not a string, malformed or out of range. */
function centsFrom(raw: RawField, convert: (dollars: number) => number | null): number | null {
  if (typeof raw !== "string") return null;
  const dollars = parseAmount(raw);
  return dollars === null ? null : convert(dollars);
}

/** Validates raw form strings (A03). Money becomes integer cents; the deadline must be a real date. */
export function parseTrackerInput(raw: RawTrackerInput): ParsedTrackerInput {
  if (typeof raw.label !== "string") return { ok: false, error: "INVALID_LABEL" };
  const label = raw.label.trim();
  if (label === "" || label.length > MAX_LABEL_LENGTH) return { ok: false, error: "INVALID_LABEL" };
  if (CONTROL_CHARS.test(label) || FORMAT_CHARS.test(label) || containsCardNumber(label)) {
    return { ok: false, error: "INVALID_LABEL" };
  }

  const targetSpendCents = centsFrom(raw.targetSpend, toCents);
  if (targetSpendCents === null) return { ok: false, error: "INVALID_TARGET" };

  const spentBlank =
    raw.spent === undefined ||
    raw.spent === null ||
    (typeof raw.spent === "string" && raw.spent.trim() === "");
  const spentCents = spentBlank ? 0 : centsFrom(raw.spent, toNonNegativeCents);
  if (spentCents === null) return { ok: false, error: "INVALID_SPENT" };

  if (typeof raw.deadline !== "string") return { ok: false, error: "INVALID_DATE" };
  const deadline = raw.deadline.trim();
  if (dayNumber(deadline) === null) return { ok: false, error: "INVALID_DATE" };

  return { ok: true, value: { label, targetSpendCents, spentCents, deadline } };
}
