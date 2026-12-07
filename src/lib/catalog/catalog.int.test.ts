import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type Db } from "@/lib/db";
import { getCatalogCards } from "@/lib/catalog/repository";
import { seedCatalog } from "@/lib/catalog/seed";
import { CARD_CATALOG } from "@/lib/rewards/catalog";
import { optimizeRewards } from "@/lib/rewards/optimizer";
import { SPEND_CATEGORIES } from "@/lib/rewards/types";

let db: Db;

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db);
});

afterAll(async () => {
  await db.$disconnect();
});

describe("schema (migrations applied to an empty database)", () => {
  it("creates the user, role, catalog, wallet, and bonus-tracker tables", async () => {
    const rows = await db.$queryRaw<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
    const tables = rows.map((r) => r.table_name);
    for (const t of [
      "User",
      "Account",
      "Session",
      "CardProduct",
      "CardRewardRate",
      "WalletCard",
      "BonusTracker",
    ]) {
      expect(tables).toContain(t);
    }
  });

  it("stores no payment-credential columns (A04)", async () => {
    const rows = await db.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns WHERE table_schema = 'public'`;
    const columns = rows.map((r) => r.column_name.toLowerCase());
    for (const forbidden of ["cardnumber", "pan", "cvv", "ssn", "accountnumber", "routingnumber"]) {
      expect(columns).not.toContain(forbidden);
    }
  });
});

describe("seed", () => {
  it("loads about ten curated cards", async () => {
    const cards = await getCatalogCards(db);
    expect(cards.length).toBeGreaterThanOrEqual(10);
    expect(cards.length).toBeLessThanOrEqual(12);
  });

  it("is idempotent: seeding twice yields identical rows", async () => {
    const before = await getCatalogCards(db);
    await seedCatalog(db);
    await seedCatalog(db);
    const after = await getCatalogCards(db);
    expect(after).toEqual(before);
    expect(await db.cardRewardRate.count()).toBe(
      after.reduce((n, c) => n + Object.keys(c.rates).length, 0),
    );
  });
});

describe("getCatalogCards", () => {
  it("returns every card with an `other` fallback rate and only known categories", async () => {
    for (const card of await getCatalogCards(db)) {
      expect(typeof card.rates.other).toBe("number");
      for (const category of Object.keys(card.rates)) {
        expect(SPEND_CATEGORIES).toContain(category);
      }
    }
  });

  it("covers dining, groceries, travel, and other across the catalog", async () => {
    const cards = await getCatalogCards(db);
    for (const category of SPEND_CATEGORIES) {
      expect(cards.some((c) => c.rates[category] !== undefined)).toBe(true);
    }
  });

  it("keeps the three HW4 cards with identical IDs, names, and rates", async () => {
    const cards = await getCatalogCards(db);
    for (const hw4 of CARD_CATALOG) {
      const fromDb = cards.find((c) => c.id === hw4.id);
      expect(fromDb).toBeDefined();
      expect(fromDb!.name).toBe(hw4.name);
      expect(fromDb!.rates).toEqual(hw4.rates);
    }
  });

  it("returns integer-cent annual fees, an as-of date, and a disclaimer-ready issuer label", async () => {
    for (const card of await getCatalogCards(db)) {
      expect(Number.isInteger(card.annualFeeCents)).toBe(true);
      expect(card.annualFeeCents).toBeGreaterThanOrEqual(0);
      expect(card.asOfDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(card.issuer.length).toBeGreaterThan(0);
    }
  });

  it("orders cards deterministically by name", async () => {
    const names = (await getCatalogCards(db)).map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("feeds the unchanged pure optimizer (same result as the HW4 static catalog)", async () => {
    const input = {
      amount: 100,
      category: "dining" as const,
      walletCardIds: CARD_CATALOG.map((c) => c.id),
    };
    expect(optimizeRewards(input, await getCatalogCards(db))).toEqual(
      optimizeRewards(input, CARD_CATALOG),
    );
  });
});

describe("database constraints (defense in depth for A03)", () => {
  it("rejects negative annual fees", async () => {
    await expect(
      db.cardProduct.update({ where: { id: "cw-starter" }, data: { annualFeeCents: -1 } }),
    ).rejects.toThrow();
  });

  it("rejects negative reward rates", async () => {
    await expect(
      db.cardRewardRate.update({
        where: { cardId_category: { cardId: "cw-starter", category: "other" } },
        data: { rateBasisPoints: -100 },
      }),
    ).rejects.toThrow();
  });

  it("rejects non-positive bonus targets and negative spend", async () => {
    const user = await db.user.create({ data: { email: `${crypto.randomUUID()}@test.invalid` } });
    const base = { userId: user.id, label: "t", deadline: new Date("2027-01-01") };
    await expect(
      db.bonusTracker.create({ data: { ...base, targetSpendCents: 0 } }),
    ).rejects.toThrow();
    await expect(
      db.bonusTracker.create({ data: { ...base, targetSpendCents: 100, spentCents: -1 } }),
    ).rejects.toThrow();
    await db.user.delete({ where: { id: user.id } });
  });
});

describe("seed never overwrites catalog edits (seed runs on every deploy)", () => {
  it("keeps an admin-edited value when seeding again", async () => {
    await db.cardProduct.update({ where: { id: "cw-starter" }, data: { annualFeeCents: 1234 } });
    try {
      await seedCatalog(db);
      const card = await db.cardProduct.findUnique({ where: { id: "cw-starter" } });
      expect(card?.annualFeeCents).toBe(1234);
    } finally {
      await db.cardProduct.update({ where: { id: "cw-starter" }, data: { annualFeeCents: 0 } });
    }
  });
});
