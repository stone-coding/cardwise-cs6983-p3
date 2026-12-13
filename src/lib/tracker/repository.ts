import type { Db } from "@/lib/db";
import { MAX_AMOUNT_DOLLARS } from "@/lib/money";
import type { TrackerInput } from "./tracker";

/**
 * Persistent, user-scoped welcome-bonus trackers (#20).
 *
 * Auth contract: `userId` is always the AUTHENTICATED user's id from the server-side guard,
 * never an owner id taken from the client. Every read and write filters by that id, so another
 * user's tracker id is indistinguishable from a missing one (A01, no IDOR).
 */

export const MAX_TRACKERS_PER_USER = 20;

export type TrackerRecord = TrackerInput & { id: string; cardProductId: string | null };

export type CreateTrackerResult =
  | { ok: true; tracker: TrackerRecord }
  | { ok: false; error: "INVALID_USER" | "UNKNOWN_CARD" | "LIMIT_REACHED" };

export type UpdateTrackerResult =
  { ok: true; tracker: TrackerRecord } | { ok: false; error: "NOT_FOUND" | "INVALID_SPENT" };

export type DeleteTrackerResult = { ok: true } | { ok: false; error: "NOT_FOUND" };

type Row = {
  id: string;
  label: string;
  cardProductId: string | null;
  targetSpendCents: number;
  spentCents: number;
  deadline: Date;
};

const SELECT = {
  id: true,
  label: true,
  cardProductId: true,
  targetSpendCents: true,
  spentCents: true,
  deadline: true,
} as const;

function toRecord(row: Row): TrackerRecord {
  return {
    id: row.id,
    label: row.label,
    cardProductId: row.cardProductId,
    targetSpendCents: row.targetSpendCents,
    spentCents: row.spentCents,
    deadline: row.deadline.toISOString().slice(0, 10),
  };
}

/** The user's trackers, soonest deadline first. */
export async function listTrackers(db: Db, userId: string): Promise<TrackerRecord[]> {
  const rows = await db.bonusTracker.findMany({
    where: { userId },
    select: SELECT,
    orderBy: [{ deadline: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toRecord);
}

/** Creates a tracker from already-validated input. The optional card must be in the catalog. */
export async function createTracker(
  db: Db,
  userId: string,
  input: TrackerInput & { cardProductId?: string | null },
): Promise<CreateTrackerResult> {
  if (userId.trim() === "") return { ok: false, error: "INVALID_USER" };
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { ok: false, error: "INVALID_USER" };

  const cardProductId = input.cardProductId ?? null;
  if (cardProductId !== null) {
    const card = await db.cardProduct.findUnique({
      where: { id: cardProductId },
      select: { id: true },
    });
    if (!card) return { ok: false, error: "UNKNOWN_CARD" };
  }

  if ((await db.bonusTracker.count({ where: { userId } })) >= MAX_TRACKERS_PER_USER) {
    return { ok: false, error: "LIMIT_REACHED" };
  }

  const row = await db.bonusTracker.create({
    data: {
      userId,
      cardProductId,
      label: input.label,
      targetSpendCents: input.targetSpendCents,
      spentCents: input.spentCents,
      deadline: new Date(`${input.deadline}T00:00:00Z`),
    },
    select: SELECT,
  });
  return { ok: true, tracker: toRecord(row) };
}

/** Sets the amount spent so far on one of the user's own trackers. */
export async function updateTrackerSpent(
  db: Db,
  userId: string,
  trackerId: string,
  spentCents: number,
): Promise<UpdateTrackerResult> {
  if (!Number.isInteger(spentCents) || spentCents < 0 || spentCents > MAX_AMOUNT_DOLLARS * 100) {
    return { ok: false, error: "INVALID_SPENT" };
  }
  const { count } = await db.bonusTracker.updateMany({
    where: { id: trackerId, userId },
    data: { spentCents },
  });
  if (count === 0) return { ok: false, error: "NOT_FOUND" };
  const row = await db.bonusTracker.findFirstOrThrow({
    where: { id: trackerId, userId },
    select: SELECT,
  });
  return { ok: true, tracker: toRecord(row) };
}

/** Deletes one of the user's own trackers. */
export async function deleteTracker(
  db: Db,
  userId: string,
  trackerId: string,
): Promise<DeleteTrackerResult> {
  const { count } = await db.bonusTracker.deleteMany({ where: { id: trackerId, userId } });
  return count === 0 ? { ok: false, error: "NOT_FOUND" } : { ok: true };
}
