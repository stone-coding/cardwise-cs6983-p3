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

export type TrackerInputError =
  | "INVALID_LABEL"
  | "INVALID_TARGET"
  | "INVALID_SPENT"
  | "INVALID_DEADLINE"
  | "DEADLINE_IN_PAST"
  | "DEADLINE_TOO_FAR"
  | "UNKNOWN_CARD";

/** Validated, bounded tracker fields, ready to persist. Never contains a user id. */
export type TrackerInput = {
  label: string;
  targetSpendCents: number;
  spentCents: number;
  deadline: string;
  cardId: string | null;
};

export type ParsedTrackerInput =
  { ok: true; input: TrackerInput } | { ok: false; error: TrackerInputError };

export type ParsedSpent = { ok: true; spentCents: number } | { ok: false; error: "INVALID_SPENT" };

/** A tracker as the UI sees it: plain data with the card name resolved and no user id. */
export type TrackerView = {
  id: string;
  label: string;
  cardProductId: string | null;
  cardName: string | null;
  targetSpendCents: number;
  spentCents: number;
  deadline: string;
};

export type TrackerListResult =
  { ok: true; trackers: TrackerView[] } | { ok: false; error: "INVALID_USER" };

export type TrackerCreateResult =
  | { ok: true; tracker: TrackerView }
  | { ok: false; error: "INVALID_USER" | "UNKNOWN_CARD" | "LIMIT_REACHED" };

export type TrackerWriteResult =
  { ok: true } | { ok: false; error: "INVALID_USER" | "INVALID_SPENT" | "NOT_FOUND" };

/** Every error code a tracker server action can return; the UI maps each to a message. */
export type BonusError = TrackerInputError | "INVALID_USER" | "LIMIT_REACHED" | "NOT_FOUND";

export type BonusActionResult = { ok: true } | { ok: false; error: BonusError };
