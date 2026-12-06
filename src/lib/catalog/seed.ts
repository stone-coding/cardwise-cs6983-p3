import type { Db } from "@/lib/db";
import type { SpendCategory } from "@/lib/rewards/types";
import { CATALOG_SEED } from "./seed-data";
import type { CatalogCard } from "./types";

/** Idempotent: upserts every card and replaces its rate rows, so running it twice changes nothing. */
export async function seedCatalog(db: Db, cards: CatalogCard[] = CATALOG_SEED): Promise<void> {
  for (const card of cards) {
    const data = {
      name: card.name,
      issuer: card.issuer,
      annualFeeCents: card.annualFeeCents,
      welcomeBonus: card.welcomeBonus,
      benefits: card.benefits,
      asOfDate: new Date(`${card.asOfDate}T00:00:00Z`),
    };
    const rates = Object.entries(card.rates).map(([category, percent]) => ({
      category: category as SpendCategory,
      rateBasisPoints: Math.round(percent * 100),
    }));
    await db.$transaction([
      db.cardProduct.upsert({ where: { id: card.id }, create: { id: card.id, ...data }, update: data }),
      db.cardRewardRate.deleteMany({ where: { cardId: card.id } }),
      db.cardRewardRate.createMany({ data: rates.map((r) => ({ cardId: card.id, ...r })) }),
    ]);
  }
}
