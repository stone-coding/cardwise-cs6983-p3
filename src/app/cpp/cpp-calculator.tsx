import { formatCents } from "@/app/format";
import type { CppError, CppResult, CppVerdict } from "@/lib/cpp/types";

export const CPP_FIELDS = ["cashPrice", "taxesFees", "pointsRequired", "baselineCpp"] as const;
type CppField = (typeof CPP_FIELDS)[number];
export type CppFormValues = Record<CppField, string>;

const ERROR_MESSAGES: Record<CppError, string> = {
  INVALID_CASH_PRICE: "Enter a cash price between $0.01 and $1,000,000 (up to 2 decimal places).",
  INVALID_FEES:
    "Enter taxes and fees between $0 and $1,000,000 (up to 2 decimal places), or leave it blank for $0.",
  INVALID_POINTS: "Enter points as a whole number from 1 to 10,000,000, digits only (no commas).",
  FEES_EXCEED_CASH: "Taxes and fees must be less than the cash price.",
  INVALID_BASELINE: "Enter a baseline between 0.01 and 100 cents per point, or leave it blank.",
};

/** The input each error belongs to, so it can be marked invalid. */
const ERROR_FIELD: Record<CppError, CppField> = {
  INVALID_CASH_PRICE: "cashPrice",
  INVALID_FEES: "taxesFees",
  INVALID_POINTS: "pointsRequired",
  FEES_EXCEED_CASH: "taxesFees",
  INVALID_BASELINE: "baselineCpp",
};

const VERDICT_TEXT: Record<CppVerdict, string> = {
  POINTS_BETTER: "Points are the better deal: this redemption beats your baseline.",
  CASH_BETTER: "Paying cash is the better deal: this redemption is below your baseline.",
  EQUAL: "About equal: this redemption matches your baseline (to 2 decimal places).",
};

type FieldSpec = {
  name: CppField;
  label: string;
  hint: string;
  placeholder: string;
  inputMode: "decimal" | "numeric";
};

const FIELD_SPECS: FieldSpec[] = [
  {
    name: "cashPrice",
    label: "Cash price (USD)",
    hint: "What the booking costs if you pay cash.",
    placeholder: "e.g. 500",
    inputMode: "decimal",
  },
  {
    name: "taxesFees",
    label: "Taxes and fees on the award (USD)",
    hint: "Cash you still pay when redeeming points. Leave blank for $0.",
    placeholder: "e.g. 50",
    inputMode: "decimal",
  },
  {
    name: "pointsRequired",
    label: "Points required",
    hint: "Whole number, digits only.",
    placeholder: "e.g. 30000 (digits only, no commas)",
    inputMode: "numeric",
  },
  {
    name: "baselineCpp",
    label: "Your baseline value, cents per point (optional)",
    hint: "What you think a point is usually worth. Leave blank to skip the comparison.",
    placeholder: "e.g. 1.5",
    inputMode: "decimal",
  },
];

export type CppCalculatorProps = {
  /** The submitted query values, echoed back into the form. */
  values: CppFormValues;
  /** `null` before the form is submitted (empty state). */
  result: CppResult | null;
  /** The parsed baseline, shown next to the verdict. */
  baselineCpp?: number;
};

/** Presentational server component: a plain GET form, so validation always runs on the server. */
export function CppCalculator({ values, result, baselineCpp }: CppCalculatorProps) {
  const invalidField = result && !result.ok ? ERROR_FIELD[result.error] : null;

  return (
    <div className="space-y-6">
      <form
        method="get"
        action="/cpp"
        noValidate
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        {FIELD_SPECS.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="block text-sm font-medium">
              {field.label}
            </label>
            <input
              id={field.name}
              name={field.name}
              type="text"
              inputMode={field.inputMode}
              autoComplete="off"
              placeholder={field.placeholder}
              defaultValue={values[field.name]}
              aria-describedby={`${field.name}-hint`}
              aria-invalid={invalidField === field.name ? true : undefined}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 aria-invalid:border-red-600"
            />
            <p id={`${field.name}-hint`} className="mt-1 text-xs text-slate-500">
              {field.hint}
            </p>
          </div>
        ))}

        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        >
          Calculate value per point
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="cpp-result-heading" className="space-y-3">
          <h2 id="cpp-result-heading" className="text-lg font-semibold">
            Result
          </h2>
          {result === null && (
            <p className="rounded-md bg-slate-100 p-3 text-slate-700">
              Enter a redemption above to see its estimated value per point.
            </p>
          )}

          {result && !result.ok && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
              {ERROR_MESSAGES[result.error]}
            </p>
          )}

          {result?.ok && (
            <div role="status" className="space-y-2 rounded-md bg-emerald-50 p-3 text-emerald-900">
              <p>
                Estimated <strong className="text-xl">{result.cpp.toFixed(2)}¢</strong> per point.
              </p>
              <p className="text-sm">
                Cash value covered by points: {formatCents(result.netCashCents)} (cash price minus
                taxes and fees).
              </p>
              {result.verdict && baselineCpp !== undefined && (
                <p className="text-sm">
                  <strong>{VERDICT_TEXT[result.verdict]}</strong> Your baseline:{" "}
                  {baselineCpp.toFixed(2)}¢ per point.
                </p>
              )}
            </div>
          )}
        </section>

        <aside
          aria-labelledby="cpp-assumptions-heading"
          className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700"
        >
          <h2 id="cpp-assumptions-heading" className="font-semibold text-slate-900">
            Assumptions
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Cents per point = (cash price − taxes and fees) ÷ points required × 100.</li>
            <li>
              Taxes and fees are cash you pay either way, so they don&apos;t count toward the value
              of your points.
            </li>
            <li>Results are rounded to 2 decimal places, and the comparison uses that rounding.</li>
            <li>
              The baseline is your own valuation. CardWise doesn&apos;t supply one or check live
              prices.
            </li>
            <li>This is an estimate, not financial advice.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
