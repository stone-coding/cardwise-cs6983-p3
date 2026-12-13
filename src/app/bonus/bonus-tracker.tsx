"use client";

import { useState, type FormEvent } from "react";
import { formatCents } from "@/app/format";
import { MAX_DEADLINE_YEARS, MAX_LABEL_LENGTH } from "@/lib/bonus/limits";
import type {
  BonusActionResult,
  BonusError,
  BonusProgress,
  BonusStatus,
  TrackerView,
} from "@/lib/bonus/types";

const ERROR_MESSAGES: Record<BonusError, string> = {
  INVALID_USER: "Your session has expired. Sign in again to manage your trackers.",
  INVALID_LABEL: `Enter a name of 1 to ${MAX_LABEL_LENGTH} characters (no line breaks).`,
  INVALID_TARGET: "Enter a spend target between $0.01 and $1,000,000 (up to 2 decimal places).",
  INVALID_SPENT:
    "Enter the amount spent so far, between $0 and $1,000,000 (up to 2 decimal places).",
  INVALID_DEADLINE: "Enter a real deadline date.",
  DEADLINE_IN_PAST: "The deadline can't be in the past (dates use UTC).",
  DEADLINE_TOO_FAR: `The deadline can be at most ${MAX_DEADLINE_YEARS} years from today.`,
  UNKNOWN_CARD: "That card is not in the CardWise catalog.",
  LIMIT_REACHED: "You have reached the tracker limit. Delete one to add another.",
  NOT_FOUND: "That tracker no longer exists. Refresh the page.",
};
const UNEXPECTED_ERROR = "Something went wrong saving your tracker. Please try again.";

const STATUS: Record<BonusStatus, { label: string; className: string }> = {
  on_track: { label: "On track", className: "bg-emerald-100 text-emerald-900" },
  due_soon: { label: "Due soon", className: "bg-amber-100 text-amber-900" },
  overdue: { label: "Overdue", className: "bg-red-100 text-red-900" },
  complete: { label: "Complete", className: "bg-sky-100 text-sky-900" },
};

export type TrackerRow = TrackerView & { progress: BonusProgress | null };

export type BonusTrackerProps = {
  trackers: TrackerRow[];
  /** Catalog cards for the optional card select: id and name only. */
  cardOptions: { id: string; name: string }[];
  /** The server's UTC date, and the latest deadline allowed. Input hints only; the server validates. */
  today: string;
  maxDeadline: string;
  maxTrackers: number;
  /** Server actions; they take the user id from the session, never from these arguments. */
  onCreate: (fields: Record<string, string>) => Promise<BonusActionResult>;
  onUpdateSpent: (trackerId: string, spent: string) => Promise<BonusActionResult>;
  onDelete: (trackerId: string) => Promise<BonusActionResult>;
};

const inputClass = "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2";

export function BonusTracker(props: BonusTrackerProps) {
  const { trackers, cardOptions, today, maxDeadline, maxTrackers } = props;
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = pending !== null;
  const atLimit = trackers.length >= maxTrackers;

  /** Runs a server action; on success the action's revalidatePath refreshes the list. */
  async function run(key: string, action: () => Promise<BonusActionResult>): Promise<boolean> {
    setPending(key);
    setError(null);
    try {
      const result = await action();
      if (!result.ok) setError(ERROR_MESSAGES[result.error]);
      return result.ok;
    } catch {
      setError(UNEXPECTED_ERROR);
      return false;
    } finally {
      setPending(null);
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(
      [...new FormData(form).entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]),
    );
    if (await run("create", () => props.onCreate(fields))) form.reset();
  }

  async function onUpdate(event: FormEvent<HTMLFormElement>, trackerId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const spent = new FormData(form).get("spent");
    const ok = await run(`update:${trackerId}`, () =>
      props.onUpdateSpent(trackerId, typeof spent === "string" ? spent : ""),
    );
    if (ok) form.reset();
  }

  function onDelete(tracker: TrackerRow) {
    if (!window.confirm(`Delete the tracker "${tracker.label}"?`)) return;
    void run(`delete:${tracker.id}`, () => props.onDelete(tracker.id));
  }

  return (
    <div className="space-y-6" aria-busy={busy}>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {busy ? "Saving…" : ""}
      </p>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Your trackers</h2>
        {trackers.length === 0 ? (
          <p className="mt-2 text-slate-600">
            No trackers yet. Add a welcome bonus below to see your progress and deadline.
          </p>
        ) : (
          <ul className="mt-3 space-y-4">
            {trackers.map((tracker) => (
              <li key={tracker.id} className="rounded-md border border-slate-100 p-4">
                <TrackerSummary tracker={tracker} />
                <form
                  onSubmit={(event) => onUpdate(event, tracker.id)}
                  className="mt-3 flex flex-wrap items-end gap-2"
                >
                  <label className="text-sm" htmlFor={`spent-${tracker.id}`}>
                    New total spent (USD)
                    <input
                      id={`spent-${tracker.id}`}
                      name="spent"
                      inputMode="decimal"
                      required
                      placeholder={(tracker.spentCents / 100).toFixed(2)}
                      className={inputClass}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                  >
                    {pending === `update:${tracker.id}` ? "Saving…" : "Update"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tracker)}
                    disabled={busy}
                    aria-label={`Delete the tracker ${tracker.label}`}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50"
                  >
                    {pending === `delete:${tracker.id}` ? "Deleting…" : "Delete"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Add a welcome bonus</h2>
        <p className="mt-1 text-sm text-slate-600">
          {trackers.length} of {maxTrackers} trackers used.
        </p>
        {atLimit ? (
          <p className="mt-2 text-slate-600">
            You have reached the limit. Delete a tracker to add another.
          </p>
        ) : (
          <form onSubmit={onCreate} className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2" htmlFor="bonus-label">
              Name
              <input
                id="bonus-label"
                name="label"
                required
                maxLength={MAX_LABEL_LENGTH}
                placeholder="e.g. Travel Elite welcome bonus"
                className={inputClass}
              />
            </label>
            <label className="text-sm" htmlFor="bonus-target">
              Spend target (USD)
              <input
                id="bonus-target"
                name="targetSpend"
                inputMode="decimal"
                required
                placeholder="e.g. 4000"
                className={inputClass}
              />
            </label>
            <label className="text-sm" htmlFor="bonus-spent">
              Spent so far (USD, optional)
              <input
                id="bonus-spent"
                name="spent"
                inputMode="decimal"
                placeholder="0"
                className={inputClass}
              />
            </label>
            <label className="text-sm" htmlFor="bonus-deadline">
              Deadline
              <input
                id="bonus-deadline"
                name="deadline"
                type="date"
                required
                min={today}
                max={maxDeadline}
                className={inputClass}
              />
            </label>
            <label className="text-sm" htmlFor="bonus-card">
              Card (optional)
              <select id="bonus-card" name="cardId" defaultValue="" className={inputClass}>
                <option value="">No card</option>
                {cardOptions.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {pending === "create" ? "Adding…" : "Add tracker"}
              </button>
            </div>
          </form>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Progress is an estimate based only on the spending you enter. Issuer terms decide which
        purchases count and whether you earn the bonus. Dates use UTC (today is {today}). CardWise
        never asks for card numbers, CVV, or bank details.
      </p>
    </div>
  );
}

function TrackerSummary({ tracker }: { tracker: TrackerRow }) {
  const { progress } = tracker;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{tracker.label}</p>
        {progress && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[progress.status].className}`}
          >
            {STATUS[progress.status].label}
          </span>
        )}
      </div>
      {tracker.cardName && <p className="text-sm text-slate-600">{tracker.cardName}</p>}
      {progress ? (
        <>
          <div
            role="progressbar"
            aria-label={`Progress for ${tracker.label}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full bg-slate-900" style={{ width: `${progress.percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-slate-700">
            {formatCents(tracker.spentCents)} of {formatCents(tracker.targetSpendCents)} (
            {progress.percent}%) · {formatCents(progress.remainingCents)} to go
          </p>
          <p className="text-sm text-slate-600">
            Deadline {tracker.deadline} · {daysText(progress)}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate-600">Progress unavailable for this tracker.</p>
      )}
    </div>
  );
}

function daysText({ daysRemaining, daysOverdue }: BonusProgress): string {
  if (daysOverdue > 0) return `${daysOverdue} ${daysOverdue === 1 ? "day" : "days"} overdue`;
  if (daysRemaining === 0) return "due today";
  return `${daysRemaining} ${daysRemaining === 1 ? "day" : "days"} left`;
}
