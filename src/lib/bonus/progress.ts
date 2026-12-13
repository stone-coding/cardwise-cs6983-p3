import { daysBetween, parseIsoDate } from "./dates";
import type { BonusProgressInput, BonusProgressResult, BonusStatus } from "./types";

/** A deadline this many days away or fewer (including today) is "due soon" (owner decision 1). */
export const DUE_SOON_DAYS = 14;

/** Complete wins over overdue (owner decision 2); a deadline of today is due soon. */
function statusFor(spent: number, target: number, daysLeft: number): BonusStatus {
  if (spent >= target) return "complete";
  if (daysLeft < 0) return "overdue";
  return daysLeft <= DUE_SOON_DAYS ? "due_soon" : "on_track";
}

/**
 * Progress towards a welcome-bonus spend target. Pure and deterministic: `today` is passed in.
 * Percent is capped at 100 and remaining spend is never negative, even when spent > target.
 */
export function bonusProgress(input: BonusProgressInput): BonusProgressResult {
  const { targetSpendCents: target, spentCents: spent } = input;
  if (!Number.isSafeInteger(target) || target <= 0) return { ok: false, error: "INVALID_TARGET" };
  if (!Number.isSafeInteger(spent) || spent < 0) return { ok: false, error: "INVALID_SPENT" };
  const deadline = parseIsoDate(input.deadline);
  if (deadline === null) return { ok: false, error: "INVALID_DEADLINE" };
  const today = parseIsoDate(input.today);
  if (today === null) return { ok: false, error: "INVALID_TODAY" };

  const days = daysBetween(today, deadline);
  return {
    ok: true,
    progress: {
      percent: Math.min(100, Math.floor((spent * 100) / target)),
      remainingCents: Math.max(0, target - spent),
      daysRemaining: Math.max(0, days),
      daysOverdue: Math.max(0, -days),
      status: statusFor(spent, target, days),
    },
  };
}
