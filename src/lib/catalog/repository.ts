import { getDb, type Db } from "@/lib/db";
import { rowsToRates } from "./rates";
import type { CatalogCard } from "./types";

/**
 * Reads the curated catalog in the HW4 `CardProduct` shape so the pure calculators stay framework-free.
 * Archived cards (#22) are hidden unless `includeArchived` is set, which only reads of cards a
 * user already holds should do.
 */
export async function getCatalogCards(
  db: Db = getDb(),
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<CatalogCard[]> {
  const rows = await db.cardProduct.findMany({
    where: includeArchived ? undefined : { archivedAt: null },
    include: { rewardRates: true },
    orderBy: { name: "asc" },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    rates: rowsToRates(row.rewardRates),
    issuer: row.issuer,
    annualFeeCents: row.annualFeeCents,
    welcomeBonus: row.welcomeBonus,
    benefits: row.benefits,
    asOfDate: row.asOfDate.toISOString().slice(0, 10),
  }));
}
