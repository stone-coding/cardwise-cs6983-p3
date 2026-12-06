import type { Db } from "@/lib/db";
import { ratesToRows } from "./rates";
import { CATALOG_SEED } from "./seed-data";
import type { CatalogCard } from "./types";

/**
 * Idempotent, insert-only bootstrap: creates any missing curated card with its rates and
 * never touches existing cards. The seed runs on every deploy (`vercel-build`), so admin
 * catalog edits (#22) must survive it.
 */
export async function seedCatalog(db: Db, cards: CatalogCard[] = CATALOG_SEED): Promise<void> {
  for (const card of cards) {
    const existing = await db.cardProduct.findUnique({
      where: { id: card.id },
      select: { id: true },
    });
    if (existing) continue;
    await db.cardProduct.create({
      data: {
        id: card.id,
        name: card.name,
        issuer: card.issuer,
        annualFeeCents: card.annualFeeCents,
        welcomeBonus: card.welcomeBonus,
        benefits: card.benefits,
        asOfDate: new Date(`${card.asOfDate}T00:00:00Z`),
        rewardRates: { create: ratesToRows(card.rates) },
      },
    });
  }
}
