import type { Prisma } from "@/generated/prisma/client";
import type { Db } from "@/lib/db";
import { MAX_AMOUNT_DOLLARS } from "@/lib/money";
import { MAX_TRACKERS_PER_USER } from "./limits";
import type {
  TrackerCreateResult,
  TrackerInput,
  TrackerListResult,
  TrackerView,
  TrackerWriteResult,
} from "./types";

/**
 * Persistent, user-scoped welcome-bonus trackers (#20).
 *
 * Auth contract: `userId` is always the AUTHENTICATED user's id from the server-side guards,
 * never a client-supplied target. Tracker ids DO come from the client, so every read and write
 * is filtered by `{ id, userId }`: another user's tracker and a nonexistent one both give
 * NOT_FOUND (A01, no existence oracle). Input arrives already parsed by `parseTrackerInput`.
 */

export { MAX_TRACKERS_PER_USER };
const MAX_CENTS = MAX_AMOUNT_DOLLARS * 100;

const INVALID_USER = { ok: false, error: "INVALID_USER" } as const;
const NOT_FOUND = { ok: false, error: "NOT_FOUND" } as const;

const VIEW_SELECT = {
  id: true,
  label: true,
  cardProductId: true,
  targetSpendCents: true,
  spentCents: true,
  deadline: true,
  cardProduct: { select: { name: true } },
} as const satisfies Prisma.BonusTrackerSelect;

type ViewRow = Prisma.BonusTrackerGetPayload<{ select: typeof VIEW_SELECT }>;

function toView(row: ViewRow): TrackerView {
  return {
    id: row.id,
    label: row.label,
    cardProductId: row.cardProductId,
    cardName: row.cardProduct?.name ?? null,
    targetSpendCents: row.targetSpendCents,
    spentCents: row.spentCents,
    deadline: row.deadline.toISOString().slice(0, 10),
  };
}

/** True when the id is non-blank and names an existing user. */
async function userExists(db: Db, userId: string): Promise<boolean> {
  if (userId.trim() === "") return false;
  return (await db.user.count({ where: { id: userId } })) === 1;
}

export async function listTrackers(db: Db, userId: string): Promise<TrackerListResult> {
  if (!(await userExists(db, userId))) return INVALID_USER;
  const rows = await db.bonusTracker.findMany({
    where: { userId },
    select: VIEW_SELECT,
    orderBy: [{ deadline: "asc" }, { label: "asc" }, { id: "asc" }],
  });
  return { ok: true, trackers: rows.map(toView) };
}

export async function createTracker(
  db: Db,
  userId: string,
  input: TrackerInput,
): Promise<TrackerCreateResult> {
  if (!(await userExists(db, userId))) return INVALID_USER;
  if (input.cardId !== null) {
    const card = await db.cardProduct.findUnique({ where: { id: input.cardId } });
    if (!card) return { ok: false, error: "UNKNOWN_CARD" };
  }
  // Count-then-insert: two simultaneous creates can exceed the limit (documented limitation).
  if ((await db.bonusTracker.count({ where: { userId } })) >= MAX_TRACKERS_PER_USER) {
    return { ok: false, error: "LIMIT_REACHED" };
  }
  const row = await db.bonusTracker.create({
    data: {
      userId,
      label: input.label,
      cardProductId: input.cardId,
      targetSpendCents: input.targetSpendCents,
      spentCents: input.spentCents,
      deadline: new Date(`${input.deadline}T00:00:00Z`),
    },
    select: VIEW_SELECT,
  });
  return { ok: true, tracker: toView(row) };
}

/** Sets a new spent total (not an increment) on the user's own tracker. */
export async function updateTrackerSpent(
  db: Db,
  userId: string,
  trackerId: string,
  spentCents: number,
): Promise<TrackerWriteResult> {
  if (!(await userExists(db, userId))) return INVALID_USER;
  if (!Number.isSafeInteger(spentCents) || spentCents < 0 || spentCents > MAX_CENTS) {
    return { ok: false, error: "INVALID_SPENT" };
  }
  const { count } = await db.bonusTracker.updateMany({
    where: { id: trackerId, userId },
    data: { spentCents },
  });
  return count === 1 ? { ok: true } : NOT_FOUND;
}

export async function deleteTracker(
  db: Db,
  userId: string,
  trackerId: string,
): Promise<TrackerWriteResult> {
  if (!(await userExists(db, userId))) return INVALID_USER;
  const { count } = await db.bonusTracker.deleteMany({ where: { id: trackerId, userId } });
  return count === 1 ? { ok: true } : NOT_FOUND;
}
