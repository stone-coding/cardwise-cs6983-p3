import type { Metadata } from "next";
import { CardComparison } from "@/app/compare/card-comparison";
import { requireUser } from "@/lib/auth/guards";
import { getCatalogCards } from "@/lib/catalog/repository";
import { compareCards } from "@/lib/comparison/compare";
import { parseCardIds } from "@/lib/comparison/parse-card-ids";

export const metadata: Metadata = { title: "Card Comparison" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser("/compare");
  const [{ cards }, catalog] = await Promise.all([searchParams, getCatalogCards()]);

  // All validation runs here on the server: parse, then check count, duplicates and the catalog allowlist.
  const selectedIds = parseCardIds(cards);
  const result = cards === undefined ? null : compareCards(selectedIds, catalog);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-2xl font-semibold">Card Comparison</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Compare two or three cards side by side: annual fee, reward rates, welcome bonus and
        benefits.
      </p>
      <CardComparison
        options={catalog.map((card) => ({ id: card.id, name: card.name }))}
        selectedIds={selectedIds}
        result={result}
      />
    </main>
  );
}
