"use client";

import { useActionState } from "react";
import { formatCents } from "@/app/format";
import { inputClass } from "@/app/ui";
import type { AdminCatalogCard } from "@/lib/catalog/admin-repository";
import { SPEND_CATEGORIES, type SpendCategory } from "@/lib/rewards/types";
import {
  archiveCardAction,
  createCardAction,
  restoreCardAction,
  updateCardAction,
  type AdminActionError,
  type AdminActionState,
} from "./actions";

export type AdminCatalogProps = { cards: AdminCatalogCard[] };

const ERROR_MESSAGES: Record<AdminActionError, string> = {
  UNAUTHENTICATED: "Your session has expired. Sign in again.",
  FORBIDDEN: "Only admins can change the catalog.",
  INVALID_ID: "Use a lowercase kebab-case ID of up to 40 characters, e.g. cw-travel-max.",
  INVALID_NAME: "Enter a name of 1–60 characters.",
  INVALID_ISSUER: "Enter an issuer of 1–60 characters.",
  INVALID_FEE: "Enter an annual fee from $0 to $1,000,000 (up to 2 decimal places).",
  INVALID_RATE: "Rates must be 0–100% with up to 2 decimals, and the 'Other' rate is required.",
  INVALID_CATEGORY: "Only the dining, groceries, travel and other categories are supported.",
  INVALID_BONUS: "Keep the welcome bonus under 200 characters.",
  INVALID_BENEFITS: "List up to 10 benefits, one per line, each under 100 characters.",
  INVALID_DATE: "Enter a real as-of date.",
  DUPLICATE_ID: "A card with this ID already exists.",
  DUPLICATE_NAME: "A card with this name already exists.",
  NOT_FOUND: "That card no longer exists.",
  ID_MISMATCH: "A card's ID cannot be changed.",
};

const CATEGORY_LABELS: Record<SpendCategory, string> = {
  dining: "Dining",
  groceries: "Groceries",
  travel: "Travel",
  other: "Other (everything else)",
};

function Feedback({ state, success }: { state: AdminActionState; success: string }) {
  if (!state) return null;
  if (state.ok) {
    return (
      <p role="status" className="text-sm text-emerald-700">
        {success}
      </p>
    );
  }
  return (
    <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">
      {ERROR_MESSAGES[state.error]}
    </p>
  );
}

function CardForm({ card }: { card?: AdminCatalogCard }) {
  const [state, action, pending] = useActionState(card ? updateCardAction : createCardAction, null);
  const prefix = card ? `edit-${card.id}` : "new";
  const field = (name: string) => `${prefix}-${name}`;

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2" aria-busy={pending}>
      {card && <input type="hidden" name="cardId" value={card.id} />}
      <div>
        <label htmlFor={field("id")} className="text-sm text-slate-700">
          Card ID
        </label>
        <input
          id={field("id")}
          name="id"
          defaultValue={card?.id}
          readOnly={Boolean(card)}
          required
          className={`${inputClass} read-only:bg-slate-50`}
        />
      </div>
      <div>
        <label htmlFor={field("name")} className="text-sm text-slate-700">
          Name
        </label>
        <input
          id={field("name")}
          name="name"
          defaultValue={card?.name}
          required
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={field("issuer")} className="text-sm text-slate-700">
          Issuer
        </label>
        <input
          id={field("issuer")}
          name="issuer"
          defaultValue={card?.issuer ?? "Illustrative (fictional)"}
          required
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={field("annualFee")} className="text-sm text-slate-700">
          Annual fee (USD)
        </label>
        <input
          id={field("annualFee")}
          name="annualFee"
          inputMode="decimal"
          defaultValue={card ? (card.annualFeeCents / 100).toFixed(2) : undefined}
          required
          className={inputClass}
        />
      </div>
      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-4">
        <legend className="mb-1 text-sm font-medium text-slate-700">Reward rates (%)</legend>
        <p id={field("rates-hint")} className="text-sm text-slate-600 sm:col-span-4">
          Leave Dining, Groceries or Travel blank to use the Other rate.
        </p>
        {SPEND_CATEGORIES.map((category) => (
          <div key={category}>
            <label htmlFor={field(`rate-${category}`)} className="text-sm text-slate-700">
              {CATEGORY_LABELS[category]}
            </label>
            <input
              id={field(`rate-${category}`)}
              name={`rate_${category}`}
              inputMode="decimal"
              defaultValue={card?.rates[category]}
              required={category === "other"}
              aria-describedby={category === "other" ? undefined : field("rates-hint")}
              className={inputClass}
            />
          </div>
        ))}
      </fieldset>
      <div className="sm:col-span-2">
        <label htmlFor={field("welcomeBonus")} className="text-sm text-slate-700">
          Welcome bonus (optional)
        </label>
        <input
          id={field("welcomeBonus")}
          name="welcomeBonus"
          defaultValue={card?.welcomeBonus ?? ""}
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={field("benefits")} className="text-sm text-slate-700">
          Benefits (one per line, optional)
        </label>
        <textarea
          id={field("benefits")}
          name="benefits"
          rows={3}
          defaultValue={card?.benefits.join("\n")}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={field("asOfDate")} className="text-sm text-slate-700">
          Data as of
        </label>
        <input
          id={field("asOfDate")}
          name="asOfDate"
          type="date"
          defaultValue={card?.asOfDate}
          required
          className={inputClass}
        />
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {pending ? "Saving…" : card ? "Save changes" : "Add card"}
        </button>
      </div>
      <div className="sm:col-span-2">
        <Feedback state={state} success={card ? "Saved." : "Card added."} />
      </div>
    </form>
  );
}

function ArchiveToggle({ card }: { card: AdminCatalogCard }) {
  const [state, action, pending] = useActionState(
    card.archived ? restoreCardAction : archiveCardAction,
    null,
  );
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="cardId" value={card.id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`${card.archived ? "Restore" : "Archive"} ${card.name}`}
        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-50"
      >
        {pending ? "Working…" : card.archived ? "Restore" : "Archive"}
      </button>
      {state && !state.ok && <Feedback state={state} success="" />}
    </form>
  );
}

/** Minimal admin catalog editor. Every change is authorized and validated on the server. */
export function AdminCatalog({ cards }: AdminCatalogProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Catalog ({cards.length} cards)</h2>
        {cards.length === 0 ? (
          <p className="mt-2 text-slate-600">The catalog is empty. Add the first card below.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {cards.map((card) => (
              <li key={card.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {card.name}
                      {card.archived && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                          Archived
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-slate-600">
                      {card.id} · {formatCents(card.annualFeeCents)} annual fee · as of{" "}
                      {card.asOfDate}
                    </p>
                  </div>
                  <ArchiveToggle card={card} />
                </div>
                <details>
                  <summary className="cursor-pointer text-sm text-slate-700">
                    Edit {card.name}
                  </summary>
                  <div className="mt-3">
                    <CardForm card={card} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold">Add a card</h2>
        <CardForm />
      </section>

      <p className="text-xs text-slate-500">
        Archived cards cannot be added to wallets, but users who already hold them keep seeing them.
        Catalog data is illustrative product metadata only: never enter card numbers or account
        data.
      </p>
    </div>
  );
}
