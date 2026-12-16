import type { Metadata } from "next";
import {
  AnnualFeeAnalyzer,
  FORM_FIELDS,
  type AnnualFeeFormValues,
  type AnnualFeeResult,
} from "@/app/annual-fee/annual-fee-analyzer";
import { analyzeCatalogCard } from "@/lib/annual-fee/analyze-catalog-card";
import { parseAnnualFeeQuery } from "@/lib/annual-fee/parse-annual-fee-query";
import { requireUser } from "@/lib/auth/guards";
import { getCatalogCards } from "@/lib/catalog/repository";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = { title: "Annual Fee Analyzer" };

export default async function AnnualFeePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser("/annual-fee");
  const [params, catalog] = await Promise.all([searchParams, getCatalogCards()]);

  // Echo back only plain strings; React escapes them when rendering.
  const values = Object.fromEntries(
    FORM_FIELDS.map((field) => {
      const raw = params[field];
      return [field, typeof raw === "string" ? raw : ""];
    }),
  ) as AnnualFeeFormValues;

  // No card in the query means the form has not been submitted yet (empty state, no error).
  let result: AnnualFeeResult = null;
  if (params.card !== undefined) {
    const parsed = parseAnnualFeeQuery(params);
    result = parsed.ok ? analyzeCatalogCard(catalog, parsed) : parsed;
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Annual Fee Analyzer</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Estimate whether a card&apos;s rewards and the benefits you actually use cover its annual
        fee.
      </p>
      <AnnualFeeAnalyzer
        cards={catalog.map(({ id, name, annualFeeCents }) => ({ id, name, annualFeeCents }))}
        values={values}
        result={result}
      />
    </main>
  );
}
