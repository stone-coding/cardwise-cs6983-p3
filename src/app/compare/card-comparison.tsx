import { formatCents } from "@/app/format";
import type {
  ComparisonError,
  ComparisonResult,
  ComparisonRow,
  RateValue,
} from "@/lib/comparison/types";
import type { SpendCategory } from "@/lib/rewards/types";

const ERROR_MESSAGES: Record<ComparisonError, string> = {
  TOO_FEW_CARDS: "Choose at least two cards to compare.",
  TOO_MANY_CARDS: "You can compare up to three cards at a time.",
  DUPLICATE_CARD: "Choose different cards: the same card was selected more than once.",
  UNKNOWN_CARD: "One of the selected cards is not in the catalog.",
};

const CATEGORY_LABELS: Record<SpendCategory, string> = {
  dining: "Dining",
  groceries: "Groceries",
  travel: "Travel",
  other: "Everything else",
};

const NOT_LISTED = "Not listed";

const SELECTS = [
  { id: "card-1", label: "First card", emptyOption: "Choose a card" },
  { id: "card-2", label: "Second card", emptyOption: "Choose a card" },
  { id: "card-3", label: "Third card (optional)", emptyOption: "None" },
] as const;

export type CardOption = { id: string; name: string };

export type CardComparisonProps = {
  /** Catalog cards the user may pick from (the server-side allowlist). */
  options: CardOption[];
  /** Ids parsed from the query string, used to keep the form filled in after submitting. */
  selectedIds: string[];
  /** `null` until the form has been submitted. */
  result: ComparisonResult | null;
};

function rowLabel(row: ComparisonRow): string {
  switch (row.key) {
    case "annualFee":
      return "Annual fee";
    case "welcomeBonus":
      return "Welcome bonus";
    case "benefits":
      return "Key benefits";
    default:
      return `${CATEGORY_LABELS[row.category]} rate`;
  }
}

function formatRate({ percent, isBase }: RateValue): string {
  return isBase ? `${percent}% (base)` : `${percent}%`;
}

function CellValue({ row, index }: { row: ComparisonRow; index: number }) {
  switch (row.key) {
    case "annualFee":
      return <>{formatCents(row.cells[index].value)}</>;
    case "welcomeBonus":
      return <>{row.cells[index].value ?? NOT_LISTED}</>;
    case "benefits": {
      const benefits = row.cells[index].value;
      if (benefits === null) return <>{NOT_LISTED}</>;
      return (
        <ul className="list-disc space-y-1 pl-4">
          {benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>
      );
    }
    default:
      return <>{formatRate(row.cells[index].value)}</>;
  }
}

export function CardComparison({ options, selectedIds, result }: CardComparisonProps) {
  if (options.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-white p-5 text-slate-600">
        The card catalog is empty, so there is nothing to compare yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <form
        method="get"
        action="/compare"
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {SELECTS.map((select, i) => (
            <div key={select.id}>
              <label htmlFor={select.id} className="block text-sm font-medium">
                {select.label}
              </label>
              <select
                id={select.id}
                name="cards"
                defaultValue={selectedIds[i] ?? ""}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">{select.emptyOption}</option>
                {options.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        >
          Compare cards
        </button>
      </form>

      <section aria-live="polite">
        {result === null && (
          <p className="text-slate-600">Choose two or three cards, then select Compare cards.</p>
        )}

        {result && !result.ok && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
            {ERROR_MESSAGES[result.error]}
          </p>
        )}

        {result?.ok && (
          <div
            role="region"
            aria-labelledby="comparison-caption"
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
          >
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption id="comparison-caption" className="p-3 text-left font-medium">
                Side-by-side comparison (estimates; best value per row is labelled Best)
              </caption>
              <thead>
                <tr className="border-b border-slate-200">
                  <th scope="col" className="p-3">
                    Attribute
                  </th>
                  {result.cards.map((card) => (
                    <th key={card.id} scope="col" className="p-3 align-bottom">
                      {card.name}
                      <span className="block text-xs font-normal text-slate-500">
                        Data as of {card.asOfDate}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.key} className="border-b border-slate-100 align-top">
                    <th scope="row" className="p-3 font-medium">
                      {rowLabel(row)}
                    </th>
                    {result.cards.map((card, i) => {
                      const isBest = row.bestCardIds.includes(card.id);
                      return (
                        <td key={card.id} className={`p-3 ${isBest ? "bg-emerald-50" : ""}`}>
                          <CellValue row={row} index={i} />
                          {isBest && (
                            <span className="ml-2 inline-block rounded bg-emerald-700 px-1.5 py-0.5 text-xs font-semibold text-white">
                              Best
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Estimates only. Card names are fictional and rates are simplified and illustrative (no caps,
        activation, or merchant-category nuances). &quot;(base)&quot; means the card does not list
        that category and earns its everyday rate. Lowest fee and highest rate are labelled Best;
        welcome bonuses and benefits are not ranked. Not financial advice.
      </p>
    </div>
  );
}
