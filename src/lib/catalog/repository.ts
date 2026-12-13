import { getDb, type Db } from "@/lib/db";
import { rowsToRates } from "./rates";
import type { CatalogCard } from "./types";

/** Reads the curated catalog in the HW4 `CardProduct` shape so the pure calculators stay framework-free. */
export async function getCatalogCards(db: Db = getDb()): Promise<CatalogCard[]> {
  const rows = await db.cardProduct.findMany({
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
