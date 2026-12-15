"use client";

import { useActionState } from "react";
import { formatCents } from "@/app/format";
import type { TrackerRecord } from "@/lib/tracker/repository";
import type { TrackerProgress, TrackerStatus } from "@/lib/tracker/tracker";
import {
  createTrackerAction,
  deleteTrackerAction,
  updateSpentAction,
  type TrackerActionError,
  type TrackerActionState,
} from "./actions";

export type TrackerView = TrackerRecord & { cardName: string | null; progress: TrackerProgress };

export type TrackerManagerProps = {
  trackers: TrackerView[];
  /** Catalog cards a tracker can be linked to (optional). */
  cards: { id: string; name: string }[];
};

const ERROR_MESSAGES: Record<TrackerActionError, string> = {
  INVALID_USER: "Your session has expired. Sign in again to manage your trackers.",
  INVALID_LABEL: "Enter a name of 1–60 characters, without card numbers or hidden characters.",
  INVALID_TARGET: "Enter a target spend above $0 and up to $1,000,000 (up to 2 decimal places).",
  INVALID_SPENT: "Enter the amount spent from $0 to $1,000,000 (up to 2 decimal places).",
  INVALID_DATE: "Enter a real deadline date.",
  UNKNOWN_CARD: "That card is not in the CardWise catalog.",
  LIMIT_REACHED: "You have reached the limit of 20 trackers. Delete one to add another.",
  NOT_FOUND: "That tracker no longer exists.",
};

const STATUS: Record<TrackerStatus, { label: string; className: string }> = {
  ON_TRACK: { label: "On track", className: "bg-emerald-50 text-emerald-800" },
  DUE_SOON: { label: "Due soon", className: "bg-amber-50 text-amber-800" },
  OVERDUE: { label: "Overdue", className: "bg-red-50 text-red-800" },
  COMPLETE: { label: "Complete", className: "bg-sky-50 text-sky-800" },
};

const inputClass = "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2";

function ActionError({ state }: { state: TrackerActionState }) {
  if (!state || state.ok) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">
      {ERROR_MESSAGES[state.error]}
    </p>
  );
}

function daysText({ status, daysRemaining, daysOverdue }: TrackerProgress): string {
  if (status === "COMPLETE") return "Target reached";
  if (status === "OVERDUE")
    return `${daysOverdue} day${daysOverdue === 1 ? "" : "s"} past the deadline`;
  if (daysRemaining === 0) return "Deadline is today";
  return `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} left`;
}

function TrackerItem({ tracker }: { tracker: TrackerView }) {
  const [updateState, updateAction, updating] = useActionState(updateSpentAction, null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteTrackerAction, null);
  const { progress } = tracker;
  const status = STATUS[progress.status];
  const busy = updating || deleting;

  return (
    <li className="space-y-3 py-4" aria-busy={busy}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-medium">{tracker.label}</p>
          <p className="text-sm text-slate-600">
            {tracker.cardName ? `${tracker.cardName} · ` : ""}Deadline {tracker.deadline}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${status.className}`}>
          {status.label}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`Progress toward ${tracker.label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full bg-slate-900" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="text-sm text-slate-700">
        {progress.percent}% · {formatCents(tracker.spentCents)} of{" "}
        {formatCents(tracker.targetSpendCents)} · {formatCents(progress.remainingCents)} to go ·{" "}
        {daysText(progress)}
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <form action={updateAction} className="flex items-end gap-2">
          <input type="hidden" name="trackerId" value={tracker.id} />
          <div>
            <label htmlFor={`spent-${tracker.id}`} className="text-sm text-slate-700">
              Amount spent so far (USD)
            </label>
            <input
              id={`spent-${tracker.id}`}
              name="spent"
              inputMode="decimal"
              defaultValue={(tracker.spentCents / 100).toFixed(2)}
              className={inputClass}
              required
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50"
          >
            {updating ? "Saving…" : "Update"}
          </button>
        </form>
        <form action={deleteAction}>
          <input type="hidden" name="trackerId" value={tracker.id} />
          <button
            type="submit"
            disabled={busy}
            aria-label={`Delete ${tracker.label}`}
            className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </form>
      </div>
      <ActionError state={updateState} />
      <ActionError state={deleteState} />
    </li>
  );
}

/** Welcome-bonus trackers for the signed-in user. Every change goes through a server action. */
export function TrackerManager({ trackers, cards }: TrackerManagerProps) {
  const [createState, createAction, creating] = useActionState(createTrackerAction, null);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Your trackers</h2>
        {trackers.length === 0 ? (
          <p className="mt-2 text-slate-600">
            No trackers yet. Add your first welcome-bonus target below.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {trackers.map((tracker) => (
              <TrackerItem key={tracker.id} tracker={tracker} />
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Add a tracker</h2>
        <form action={createAction} className="mt-3 grid gap-4 sm:grid-cols-2" aria-busy={creating}>
          <div className="sm:col-span-2">
            <label htmlFor="label" className="text-sm text-slate-700">
              Name
            </label>
            <input id="label" name="label" maxLength={60} required className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="card" className="text-sm text-slate-700">
              Card (optional)
            </label>
            <select id="card" name="card" defaultValue="" className={inputClass}>
              <option value="">No card</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="targetSpend" className="text-sm text-slate-700">
              Target spend (USD)
            </label>
            <input
              id="targetSpend"
              name="targetSpend"
              inputMode="decimal"
              required
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="spent" className="text-sm text-slate-700">
              Spent so far (USD)
            </label>
            <input
              id="spent"
              name="spent"
              inputMode="decimal"
              placeholder="0"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="deadline" className="text-sm text-slate-700">
              Deadline
            </label>
            <input id="deadline" name="deadline" type="date" required className={inputClass} />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {creating ? "Adding…" : "Add tracker"}
            </button>
          </div>
        </form>
        <div className="mt-3">
          <ActionError state={createState} />
        </div>
      </section>

      <p className="text-xs text-slate-500">
        You enter every amount yourself. CardWise never connects to your bank or reads transactions.
        Bonus terms vary by issuer; check your card&apos;s terms for what counts as eligible spend.
      </p>
    </div>
  );
}
