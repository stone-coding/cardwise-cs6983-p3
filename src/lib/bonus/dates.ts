/**
 * Calendar dates for the Welcome Bonus Tracker as `YYYY-MM-DD` strings. All math is in UTC,
 * so a date never shifts with the server's or the user's timezone (owner decision 3, #20).
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Splits a `YYYY-MM-DD` string into numeric year, month (1-12) and day. */
function parts(date: string): [year: number, month: number, day: number] {
  const [year, month, day] = date.split("-").map(Number);
  return [year, month, day];
}

function utcMs(date: string): number {
  const [year, month, day] = parts(date);
  return Date.UTC(year, month - 1, day);
}

function format(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Returns the trimmed date if it is `YYYY-MM-DD` and a real calendar day, else null. */
export function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!ISO_DATE.test(trimmed)) return null;
  // Date.UTC rolls invalid days over (Feb 30 -> Mar 2), so a round trip must give the same string.
  return format(utcMs(trimmed)) === trimmed ? trimmed : null;
}

/** Whole days from `from` to `to`; negative when `to` is earlier. Both must be valid ISO dates. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utcMs(to) - utcMs(from)) / MS_PER_DAY);
}

/** The UTC calendar date of `now`. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Adds whole years; Feb 29 becomes Feb 28 when the target year has no leap day. */
export function addYearsUtc(date: string, years: number): string {
  const [year, month, day] = parts(date);
  const targetYear = year + years;
  const lastDayOfMonth = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  return format(Date.UTC(targetYear, month - 1, Math.min(day, lastDayOfMonth)));
}
