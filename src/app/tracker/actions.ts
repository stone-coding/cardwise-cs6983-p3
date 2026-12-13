"use server";

import { revalidatePath } from "next/cache";
import { authorizeRequest } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { toNonNegativeCents } from "@/lib/money";
import { parseAmount } from "@/lib/rewards/parse-amount";
import { createTracker, deleteTracker, updateTrackerSpent } from "@/lib/tracker/repository";
import { parseTrackerInput, type TrackerInputError } from "@/lib/tracker/tracker";

/**
 * Tracker mutations. The owner always comes from the server-side session (A01), never from the
 * form; every field is validated here on the server (A03). The repository scopes each write to
 * that owner, so another user's tracker id is treated as not found.
 */
export type TrackerActionError =
  TrackerInputError | "INVALID_USER" | "UNKNOWN_CARD" | "LIMIT_REACHED" | "NOT_FOUND";

export type TrackerActionState = { ok: true } | { ok: false; error: TrackerActionError } | null;

/** A text form field, or undefined for a missing field or an uploaded file. */
function text(data: FormData, name: string): string | undefined {
  const value = data.get(name);
  return typeof value === "string" ? value : undefined;
}

async function sessionUserId(): Promise<string | null> {
  const auth = await authorizeRequest("USER");
  return auth.ok ? auth.user.id : null;
}

function done(result: { ok: true } | { ok: false; error: TrackerActionError }): TrackerActionState {
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/tracker");
  return { ok: true };
}

export async function createTrackerAction(
  _prev: TrackerActionState,
  data: FormData,
): Promise<TrackerActionState> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };

  const parsed = parseTrackerInput({
    label: text(data, "label"),
    targetSpend: text(data, "targetSpend") ?? [],
    spent: data.has("spent") ? (text(data, "spent") ?? []) : undefined,
    deadline: text(data, "deadline"),
  });
  if (!parsed.ok) return parsed;

  const card = text(data, "card")?.trim();
  return done(
    await createTracker(getDb(), userId, { ...parsed.value, cardProductId: card || null }),
  );
}

export async function updateSpentAction(
  _prev: TrackerActionState,
  data: FormData,
): Promise<TrackerActionState> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };

  const trackerId = text(data, "trackerId");
  if (!trackerId) return { ok: false, error: "NOT_FOUND" };
  const spent = parseAmount(text(data, "spent") ?? "");
  const spentCents = spent === null ? null : toNonNegativeCents(spent);
  if (spentCents === null) return { ok: false, error: "INVALID_SPENT" };

  return done(await updateTrackerSpent(getDb(), userId, trackerId, spentCents));
}

export async function deleteTrackerAction(
  _prev: TrackerActionState,
  data: FormData,
): Promise<TrackerActionState> {
  const userId = await sessionUserId();
  if (!userId) return { ok: false, error: "INVALID_USER" };

  const trackerId = text(data, "trackerId");
  if (!trackerId) return { ok: false, error: "NOT_FOUND" };
  return done(await deleteTracker(getDb(), userId, trackerId));
}
