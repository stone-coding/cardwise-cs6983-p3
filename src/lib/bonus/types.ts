/** Welcome Bonus Tracker domain types (#20). Money is integer cents; dates are `YYYY-MM-DD` (UTC). */

export type BonusStatus = "on_track" | "due_soon" | "overdue" | "complete";

export type BonusProgressInput = {
  targetSpendCents: number;
  spentCents: number;
  deadline: string;
  today: string;
};

export type BonusProgress = {
  /** 0-100, rounded down, so it reaches 100 only when the target is met. */
  percent: number;
  /** Never negative. */
  remainingCents: number;
  daysRemaining: number;
  daysOverdue: number;
  status: BonusStatus;
};

export type ProgressError =
  "INVALID_TARGET" | "INVALID_SPENT" | "INVALID_DEADLINE" | "INVALID_TODAY";

export type BonusProgressResult =
  { ok: true; progress: BonusProgress } | { ok: false; error: ProgressError };
