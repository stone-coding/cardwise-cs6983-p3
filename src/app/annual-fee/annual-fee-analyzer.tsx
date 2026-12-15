import { formatCents } from "@/app/format";
import { inputClass } from "@/app/ui";
import type { AnalyzeCatalogCardResult } from "@/lib/annual-fee/analyze-catalog-card";
import {
  BENEFIT_FIELDS,
  SPEND_FIELDS,
  type AnnualFeeQueryError,
} from "@/lib/annual-fee/parse-annual-fee-query";
import type { SpendCategory } from "@/lib/rewards/types";

export const FORM_FIELDS = ["card", ...Object.values(SPEND_FIELDS), ...BENEFIT_FIELDS] as const;
export type AnnualFeeFormValues = Record<(typeof FORM_FIELDS)[number], string>;

export type AnnualFeeResult =
  AnalyzeCatalogCardResult | { ok: false; error: AnnualFeeQueryError } | null;

export type AnnualFeeAnalyzerProps = {
  cards: { id: string; name: string; annualFeeCents: number }[];
  values: AnnualFeeFormValues;
  result: AnnualFeeResult;
};

type ErrorCode = Extract<NonNullable<AnnualFeeResult>, { ok: false }>["error"];

const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_CARD: "Choose a card to analyze.",
  UNKNOWN_CARD: "That card is not in the CardWise catalog.",
  INVALID_SPEND:
    "Enter yearly spend as a plain amount from $0 to $1,000,000 (up to 2 decimal places).",
  INVALID_BENEFIT:
    "Enter each benefit value as a plain amount from $0 to $1,000,000 (up to 2 decimal places), or leave it blank.",
  INVALID_ANNUAL_FEE: "This card's annual fee in the catalog is invalid. Please report it.",
  INVALID_CATEGORY: "Choose a valid spending category.",
};

const CATEGORY_LABELS: Record<SpendCategory, string> = {
  dining: "Dining",
  groceries: "Groceries",
  travel: "Travel",
  other: "Everything else",
};

/** Server-rendered GET form: inputs are validated on the server, never in the browser only. */
export function AnnualFeeAnalyzer({ cards, values, result }: AnnualFeeAnalyzerProps) {
  if (cards.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-white p-5 text-slate-600">
        The card catalog is empty, so there is nothing to analyze yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <form
        method="get"
        action="/annual-fee"
        noValidate
        className="space-y-5 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div>
          <label htmlFor="card" className="font-medium">
            Card
          </label>
          <select id="card" name="card" defaultValue={values.card} className={inputClass} required>
            <option value="">Choose a card…</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name} (annual fee {formatCents(card.annualFeeCents)})
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="font-medium">Estimated yearly spend (USD)</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {(Object.entries(SPEND_FIELDS) as [SpendCategory, string][]).map(
              ([category, field]) => (
                <div key={field}>
                  <label htmlFor={field} className="text-sm text-slate-700">
                    {CATEGORY_LABELS[category]}
                  </label>
                  <input
                    id={field}
                    name={field}
                    inputMode="decimal"
                    placeholder="0"
                    defaultValue={values[field as keyof AnnualFeeFormValues]}
                    className={inputClass}
                  />
                </div>
              ),
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-medium">Benefits you actually use (USD per year)</legend>
          <p className="text-sm text-slate-600">
            Only values you enter here count. Leave a field blank if you don&apos;t use a benefit.
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {BENEFIT_FIELDS.map((field, index) => (
              <div key={field}>
                <label htmlFor={field} className="text-sm text-slate-700">
                  Benefit {index + 1}
                </label>
                <input
                  id={field}
                  name={field}
                  inputMode="decimal"
                  placeholder="e.g. 100"
                  defaultValue={values[field]}
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        >
          Estimate net value
        </button>
      </form>

      {result === null && (
        <p className="text-slate-600">
          Choose a card and enter your yearly spend, then select Estimate net value.
        </p>
      )}

      {result && !result.ok && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
          {ERROR_MESSAGES[result.error]}
        </p>
      )}

      {result?.ok && (
        <section
          aria-labelledby="annual-fee-result"
          className="rounded-lg border border-slate-200 bg-white p-5"
        >
          <h2 id="annual-fee-result" className="text-lg font-semibold">
            Estimated yearly value of {result.cardName}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
            <dt>Estimated rewards</dt>
            <dd className="text-right">{formatCents(result.rewardsCents)}</dd>
            <dt>Benefits you entered</dt>
            <dd className="text-right">{formatCents(result.benefitsCents)}</dd>
            <dt>Annual fee</dt>
            <dd className="text-right">−{formatCents(result.annualFeeCents)}</dd>
            <dt className="border-t border-slate-200 pt-1 font-semibold">Net value</dt>
            <dd className="border-t border-slate-200 pt-1 text-right font-semibold">
              {formatCents(result.netValueCents)}
            </dd>
          </dl>
          <p className="mt-3">{result.description}</p>
          <p className="mt-1 text-sm text-slate-600">
            The alternative here is not holding this card: no fee, no rewards, no benefits.
          </p>
        </section>
      )}

      <p className="text-xs text-slate-600">
        Estimates only, not financial advice. Rewards use the card&apos;s simplified, illustrative
        catalog rates (no caps, activation or merchant-category nuances). Card names are fictional.
      </p>
    </div>
  );
}
