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

async function sessionUserId(): Promise<string | null> {
  const auth = await authorizeRequest("USER");
  return auth.ok ? auth.user.id : null;
}

/** Refreshes /bonus only after a successful write; repository errors pass through unchanged. */
function done(result: { ok: true } | { ok: false; error: BonusError }): BonusActionResult {
  if (!result.ok) return result;
  revalidatePath("/bonus");
  return { ok: true };
}

export async function createTrackerAction(fields: unknown): Promise<BonusActionResult> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };
  const parsed = parseTrackerInput(isRecord(fields) ? fields : {}, todayUtc());
  if (!parsed.ok) return parsed;
  return done(await createTracker(getDb(), userId, parsed.input));
}

export async function updateSpentAction(
  trackerId: unknown,
  spent: unknown,
): Promise<BonusActionResult> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };
  if (!isTrackerId(trackerId)) return { ok: false, error: "NOT_FOUND" };
  const parsed = parseSpentInput(spent);
  if (!parsed.ok) return parsed;
  return done(await updateTrackerSpent(getDb(), userId, trackerId, parsed.spentCents));
}

export async function deleteTrackerAction(trackerId: unknown): Promise<BonusActionResult> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };
  if (!isTrackerId(trackerId)) return { ok: false, error: "NOT_FOUND" };
  return done(await deleteTracker(getDb(), userId, trackerId));
}
