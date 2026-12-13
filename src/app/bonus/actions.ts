"use server";

import { revalidatePath } from "next/cache";
import { authorizeRequest } from "@/lib/auth/guards";
import { todayUtc } from "@/lib/bonus/dates";
import { parseSpentInput, parseTrackerInput } from "@/lib/bonus/parse-tracker-input";
import { createTracker, deleteTracker, updateTrackerSpent } from "@/lib/bonus/repository";
import type { BonusActionResult, BonusError } from "@/lib/bonus/types";
import { getDb } from "@/lib/db";

/**
 * Welcome Bonus Tracker mutations (#20). Each call authorizes first, and the user id always
 * comes from the server-side session (A01), never from the client. The client sends only raw
 * form strings and a tracker id, which are validated here before any database access (A03).
 */

const MAX_TRACKER_ID_LENGTH = 64;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTrackerId(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= MAX_TRACKER_ID_LENGTH;
}

type Outcome = { ok: true } | { ok: false; error: BonusError };

/**
 * Authorizes first, then runs `write` with the session user id. On success it refreshes /bonus;
 * any error (auth, validation or repository) is returned unchanged and nothing is revalidated.
 */
async function asUser(
  write: (userId: string) => Promise<Outcome> | Outcome,
): Promise<BonusActionResult> {
  const auth = await authorizeRequest("USER");
  if (!auth.ok) return { ok: false, error: "INVALID_USER" };
  const result = await write(auth.user.id);
  if (!result.ok) return result;
  revalidatePath("/bonus");
  return { ok: true };
}

export async function createTrackerAction(fields: unknown): Promise<BonusActionResult> {
  return asUser((userId) => {
    const parsed = parseTrackerInput(isRecord(fields) ? fields : {}, todayUtc());
    return parsed.ok ? createTracker(getDb(), userId, parsed.input) : parsed;
  });
}

export async function updateSpentAction(
  trackerId: unknown,
  spent: unknown,
): Promise<BonusActionResult> {
  return asUser((userId) => {
    if (!isTrackerId(trackerId)) return { ok: false, error: "NOT_FOUND" };
    const parsed = parseSpentInput(spent);
    return parsed.ok ? updateTrackerSpent(getDb(), userId, trackerId, parsed.spentCents) : parsed;
  });
}

export async function deleteTrackerAction(trackerId: unknown): Promise<BonusActionResult> {
  return asUser((userId) =>
    isTrackerId(trackerId)
      ? deleteTracker(getDb(), userId, trackerId)
      : { ok: false, error: "NOT_FOUND" },
  );
}
