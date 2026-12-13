import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  archiveCard,
  createCard,
  listAllCards,
  restoreCard,
  updateCard,
} from "@/lib/catalog/admin-repository";
import { getCatalogCards } from "@/lib/catalog/repository";
import { seedCatalog } from "@/lib/catalog/seed";
import type { CatalogCard } from "@/lib/catalog/types";
import { createPrismaClient, type Db } from "@/lib/db";
import { addWalletCard, listWalletCards, optimizeWallet } from "@/lib/wallet/repository";

/**
 * Admin-only catalog maintenance (#22). Every write re-reads the actor's role from the
 * database (A01): USER and anonymous actors are denied, and nothing changes.
 * Each test uses its own users and card ids and removes them afterwards.
 */
let db: Db;
const userIds: string[] = [];
const cardIds: string[] = [];

async function newUser(role: "USER" | "ADMIN"): Promise<string> {
  const user = await db.user.create({
    data: { email: `admin-cat-${randomUUID()}@test.invalid`, role },
  });
  userIds.push(user.id);
  return user.id;
}

function newCard(overrides: Partial<CatalogCard> = {}): CatalogCard {
  const suffix = randomUUID().slice(0, 8);
  const card: CatalogCard = {
    id: `cw-test-${suffix}`,
    name: `Test Card ${suffix}`,
    issuer: "Illustrative (fictional)",
    annualFeeCents: 9500,
    welcomeBonus: null,
    benefits: ["Test benefit"],
    asOfDate: "2026-12-13",
    rates: { travel: 5, other: 1 },
    ...overrides,
  };
  cardIds.push(card.id);
  return card;
}

async function created(adminId: string, card = newCard()): Promise<CatalogCard> {
  const result = await createCard(db, adminId, card);
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return card;
}

async function auditOf(id: string) {
  return db.cardProduct.findUniqueOrThrow({
    where: { id },
    select: { updatedById: true, updatedAt: true, archivedAt: true },
  });
}

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db);
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: userIds } } });
  await db.cardProduct.deleteMany({ where: { id: { in: cardIds } } });
  await db.$disconnect();
});

describe("authorization: every admin operation (AC1)", () => {
  it("denies a USER as FORBIDDEN and changes nothing", async () => {
    const admin = await newUser("ADMIN");
    const user = await newUser("USER");
    const existing = await created(admin);
    const fresh = newCard();

    await expect(listAllCards(db, user)).resolves.toEqual({ ok: false, error: "FORBIDDEN" });
    await expect(createCard(db, user, fresh)).resolves.toEqual({ ok: false, error: "FORBIDDEN" });
    await expect(
      updateCard(db, user, existing.id, { ...existing, annualFeeCents: 1 }),
    ).resolves.toEqual({ ok: false, error: "FORBIDDEN" });
    await expect(archiveCard(db, user, existing.id)).resolves.toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
    await expect(restoreCard(db, user, existing.id)).resolves.toEqual({
      ok: false,
      error: "FORBIDDEN",
    });

    expect(await db.cardProduct.findUnique({ where: { id: fresh.id } })).toBeNull();
    const stored = (await getCatalogCards(db)).find((c) => c.id === existing.id);
    expect(stored?.annualFeeCents).toBe(9500);
    expect((await auditOf(existing.id)).archivedAt).toBeNull();
  });

  it.each([null, "", "no-such-user"])(
    "denies a missing actor (%j) as UNAUTHENTICATED",
    async (actor) => {
      await expect(createCard(db, actor, newCard())).resolves.toEqual({
        ok: false,
        error: "UNAUTHENTICATED",
      });
    },
  );

  it("denies an admin who has since been demoted (role read from the database)", async () => {
    const admin = await newUser("ADMIN");
    await db.user.update({ where: { id: admin }, data: { role: "USER" } });
    await expect(createCard(db, admin, newCard())).resolves.toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
  });
});

describe("createCard", () => {
  it("adds the card to the catalog with rates and audit fields", async () => {
    const admin = await newUser("ADMIN");
    const card = await created(admin);
    expect((await getCatalogCards(db)).find((c) => c.id === card.id)).toEqual(card);
    expect((await auditOf(card.id)).updatedById).toBe(admin);
  });

  it("rejects a duplicate id or name without changing the existing card", async () => {
    const admin = await newUser("ADMIN");
    const card = await created(admin);
    await expect(createCard(db, admin, { ...newCard(), id: card.id })).resolves.toEqual({
      ok: false,
      error: "DUPLICATE_ID",
    });
    await expect(createCard(db, admin, { ...newCard(), name: card.name })).resolves.toEqual({
      ok: false,
      error: "DUPLICATE_NAME",
    });
    expect((await getCatalogCards(db)).find((c) => c.id === card.id)).toEqual(card);
  });
});

describe("createCard under concurrency (security-review finding 1)", () => {
  it("reports DUPLICATE_ID, not a crash, when two admins create the same id at once", async () => {
    const admin = await newUser("ADMIN");
    const card = newCard();
    const results = await Promise.all([createCard(db, admin, card), createCard(db, admin, card)]);
    expect(results).toEqual(
      expect.arrayContaining([{ ok: true }, { ok: false, error: "DUPLICATE_ID" }]),
    );
  });
});

describe("updateCard", () => {
  it("replaces fields and rates, and records who changed it and when", async () => {
    const admin = await newUser("ADMIN");
    const editor = await newUser("ADMIN");
    const card = await created(admin);
    const before = await auditOf(card.id);

    const edited = { ...card, annualFeeCents: 0, rates: { dining: 3, other: 1.5 }, benefits: [] };
    await expect(updateCard(db, editor, card.id, edited)).resolves.toEqual({ ok: true });

    expect((await getCatalogCards(db)).find((c) => c.id === card.id)).toEqual(edited);
    const after = await auditOf(card.id);
    expect(after.updatedById).toBe(editor);
    expect(after.updatedAt.getTime()).toBeGreaterThanOrEqual(before.updatedAt.getTime());
  });

  it("returns NOT_FOUND for an unknown card", async () => {
    const admin = await newUser("ADMIN");
    const card = newCard();
    await expect(updateCard(db, admin, card.id, card)).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
  });

  it("does not allow changing a card's id", async () => {
    const admin = await newUser("ADMIN");
    const card = await created(admin);
    await expect(updateCard(db, admin, card.id, { ...card, id: "cw-renamed" })).resolves.toEqual({
      ok: false,
      error: "ID_MISMATCH",
    });
  });
});

describe("archiveCard and restoreCard (AC3)", () => {
  it("hides an archived card from new wallet additions but keeps existing wallets readable", async () => {
    const admin = await newUser("ADMIN");
    const holder = await newUser("USER");
    const newcomer = await newUser("USER");
    const card = await created(admin);
    expect((await addWalletCard(db, holder, card.id)).ok).toBe(true);

    await expect(archiveCard(db, admin, card.id)).resolves.toEqual({ ok: true });
    expect((await auditOf(card.id)).archivedAt).not.toBeNull();

    expect((await getCatalogCards(db)).map((c) => c.id)).not.toContain(card.id);
    await expect(addWalletCard(db, newcomer, card.id)).resolves.toEqual({
      ok: false,
      error: "UNKNOWN_CARD",
    });

    const wallet = await listWalletCards(db, holder);
    expect(wallet.ok && wallet.cards.map((c) => c.id)).toContain(card.id);
    const ranked = await optimizeWallet(db, holder, { amount: 100, category: "travel" });
    expect(ranked.ok && ranked.results.map((r) => r.cardId)).toContain(card.id);
  });

  it("lists archived cards for admins and can restore them", async () => {
    const admin = await newUser("ADMIN");
    const card = await created(admin);
    await archiveCard(db, admin, card.id);

    const listed = await listAllCards(db, admin);
    expect(listed.ok && listed.cards.find((c) => c.id === card.id)?.archived).toBe(true);

    await expect(restoreCard(db, admin, card.id)).resolves.toEqual({ ok: true });
    expect((await getCatalogCards(db)).map((c) => c.id)).toContain(card.id);
  });

  it("returns NOT_FOUND when archiving an unknown card", async () => {
    const admin = await newUser("ADMIN");
    await expect(archiveCard(db, admin, "cw-not-there")).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
  });
});
