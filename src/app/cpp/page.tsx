import type { Metadata } from "next";
import { CppCalculator, CPP_FIELDS, type CppFormValues } from "@/app/cpp/cpp-calculator";
import { requireUser } from "@/lib/auth/guards";
import { calculateCpp } from "@/lib/cpp/calculate-cpp";
import { parseCppInput } from "@/lib/cpp/parse-cpp-input";
import type { CppResult } from "@/lib/cpp/types";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = { title: "Travel Points Calculator" };

export default async function CppPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireUser("/cpp");
  const params = await searchParams;

  // Echo back only plain strings; React escapes them when rendering.
  const values = Object.fromEntries(
    CPP_FIELDS.map((field) => {
      const raw = params[field];
      return [field, typeof raw === "string" ? raw : ""];
    }),
  ) as CppFormValues;

  // No field in the query means the form has not been submitted yet (empty state, no error).
  const submitted = CPP_FIELDS.some((field) => params[field] !== undefined);
  let result: CppResult | null = null;
  let baselineCpp: number | undefined;
  if (submitted) {
    const parsed = parseCppInput({
      cashPrice: params.cashPrice,
      taxesFees: params.taxesFees,
      pointsRequired: params.pointsRequired,
      baselineCpp: params.baselineCpp,
    });
    result = parsed.ok ? calculateCpp(parsed.input) : parsed;
    baselineCpp = parsed.ok ? parsed.input.baselineCpp : undefined;
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">Travel Points Calculator</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Work out how many cents each point is worth on a redemption, and compare it with paying
        cash.
      </p>
      <CppCalculator values={values} result={result} baselineCpp={baselineCpp} />
    </main>
  );
}
