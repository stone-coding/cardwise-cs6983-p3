import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type Db } from "@/lib/db";
import { seedCatalog } from "@/lib/catalog/seed";
import {
  addWalletCard,
  listWalletCards,
  optimizeWallet,
  removeWalletCard,
} from "@/lib/wallet/repository";

/**
 * Persistent, user-scoped wallet (#4). Every function takes the AUTHENTICATED user's id
 * (supplied by the server-side `requireUser()` guard), never a client-chosen target id.
 * Each test creates its own users with random emails and deletes only those users afterwards.
 */
let db: Db;
const createdUserIds: string[] = [];

async function newUser(): Promise<string> {
  const user = await db.user.create({ data: { email: `wallet-${randomUUID()}@test.invalid` } });
  createdUserIds.push(user.id);
  return user.id;
}

async function rowsFor(userId: string): Promise<string[]> {
  const rows = await db.walletCard.findMany({
    where: { userId },
    orderBy: { cardProductId: "asc" },
  });
  return rows.map((r) => r.cardProductId);
}

async function cardIdsOf(userId: string): Promise<string[]> {
  const result = await listWalletCards(db, userId);
  if (!result.ok) throw new Error(`expected ok result, got ${result.error}`);
  return result.cards.map((c) => c.id);
}

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db);
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await db.$disconnect();
});

describe("addWalletCard", () => {
  it("persists the card so a new Prisma client (a new session) still sees it", async () => {
    const alice = await newUser();
    const result = await addWalletCard(db, alice, "cw-dining-plus");
    expect(result).toEqual({ ok: true, wallet: { userId: alice, cardIds: ["cw-dining-plus"] } });

    const otherSession = createPrismaClient(process.env.DATABASE_URL!);
    try {
      const listed = await listWalletCards(otherSession, alice);
      expect(listed.ok && listed.cards.map((c) => c.id)).toEqual(["cw-dining-plus"]);
    } finally {
      await otherSession.$disconnect();
    }
  });

  it("is idempotent: adding the same card twice keeps one row", async () => {
    const alice = await newUser();
    await addWalletCard(db, alice, "cw-flat-two");
    const second = await addWalletCard(db, alice, "cw-flat-two");
    expect(second).toEqual({ ok: true, wallet: { userId: alice, cardIds: ["cw-flat-two"] } });
    expect(await rowsFor(alice)).toEqual(["cw-flat-two"]);
  });

  it.each(["cw-unknown", "", "CW-DINING-PLUS", "cw-dining-plus ", "<script>"])(
    "rejects a card id that is not in the DB catalog (%j) and writes nothing",
    async (cardId) => {
      const alice = await newUser();
      expect(await addWalletCard(db, alice, cardId)).toEqual({ ok: false, error: "UNKNOWN_CARD" });
      expect(await rowsFor(alice)).toEqual([]);
    },
  );

  it("accepts catalog cards that exist only in the database (not the HW4 static catalog)", async () => {
    const alice = await newUser();
    const result = await addWalletCard(db, alice, "cw-travel-elite");
    expect(result.ok).toBe(true);
    expect(await rowsFor(alice)).toEqual(["cw-travel-elite"]);
  });
});

describe("removeWalletCard", () => {
  it("persists the removal", async () => {
    const alice = await newUser();
    await addWalletCard(db, alice, "cw-dining-plus");
    await addWalletCard(db, alice, "cw-flat-two");
    const result = await removeWalletCard(db, alice, "cw-dining-plus");
    expect(result).toEqual({ ok: true, wallet: { userId: alice, cardIds: ["cw-flat-two"] } });
    expect(await rowsFor(alice)).toEqual(["cw-flat-two"]);
  });

  it("treats removing a card that is not in the wallet as a successful no-op", async () => {
    const alice = await newUser();
    await addWalletCard(db, alice, "cw-flat-two");
    for (const cardId of ["cw-dining-plus", "cw-unknown"]) {
      expect(await removeWalletCard(db, alice, cardId)).toEqual({
        ok: true,
        wallet: { userId: alice, cardIds: ["cw-flat-two"] },
      });
    }
    expect(await rowsFor(alice)).toEqual(["cw-flat-two"]);
  });
});

describe("listWalletCards", () => {
  it("returns an empty list for a new user", async () => {
    const alice = await newUser();
    expect(await listWalletCards(db, alice)).toEqual({ ok: true, cards: [] });
  });

  it("returns the catalog details the UI needs (name, annual fee, as-of date), sorted by name", async () => {
    const alice = await newUser();
    for (const id of ["cw-travel-elite", "cw-dining-plus", "cw-grocery-saver"])
      await addWalletCard(db, alice, id);
    const result = await listWalletCards(db, alice);
    if (!result.ok) throw new Error(result.error);
    expect(result.cards.map((c) => c.name)).toEqual([
      "Dining Plus",
      "Grocery Saver",
      "Travel Elite",
    ]);
    const travelElite = result.cards.find((c) => c.id === "cw-travel-elite")!;
    expect(travelElite.annualFeeCents).toBe(39500);
    expect(travelElite.asOfDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(travelElite.rates).toEqual({ travel: 5, dining: 3, other: 1 });
  });
});

describe("IDOR: wallets are keyed by the authenticated user id (A01)", () => {
  it("user B's add, remove, and list never see or change user A's wallet", async () => {
    const alice = await newUser();
    const bob = await newUser();
    await addWalletCard(db, alice, "cw-dining-plus");
    await addWalletCard(db, alice, "cw-flat-two");

    expect(await listWalletCards(db, bob)).toEqual({ ok: true, cards: [] });
    expect(await removeWalletCard(db, bob, "cw-dining-plus")).toEqual({
      ok: true,
      wallet: { userId: bob, cardIds: [] },
    });
    expect(await addWalletCard(db, bob, "cw-dining-plus")).toEqual({
      ok: true,
      wallet: { userId: bob, cardIds: ["cw-dining-plus"] },
    });
    await removeWalletCard(db, bob, "cw-dining-plus");

    expect(await rowsFor(alice)).toEqual(["cw-dining-plus", "cw-flat-two"]);
    expect(await cardIdsOf(alice)).toEqual(["cw-dining-plus", "cw-flat-two"]);
    expect(await rowsFor(bob)).toEqual([]);
  });

  it("optimizes only over the authenticated user's own cards", async () => {
    const alice = await newUser();
    const bob = await newUser();
    await addWalletCard(db, alice, "cw-dining-plus");
    await addWalletCard(db, bob, "cw-flat-two");
    const result = await optimizeWallet(db, bob, { amount: 100, category: "dining" });
    expect(result.ok && result.results.map((r) => r.cardId)).toEqual(["cw-flat-two"]);
  });
});

describe("invalid user id", () => {
  it.each(["", "   "])(
    "returns INVALID_USER for a blank user id (%j) from every operation",
    async (userId) => {
      const invalid = { ok: false, error: "INVALID_USER" };
      expect(await addWalletCard(db, userId, "cw-dining-plus")).toEqual(invalid);
      expect(await removeWalletCard(db, userId, "cw-dining-plus")).toEqual(invalid);
      expect(await listWalletCards(db, userId)).toEqual(invalid);
      expect(await optimizeWallet(db, userId, { amount: 100, category: "dining" })).toEqual(
        invalid,
      );
    },
  );

  it("returns INVALID_USER for a user id that does not exist, and writes nothing", async () => {
    const ghost = `ghost-${randomUUID()}`;
    const invalid = { ok: false, error: "INVALID_USER" };
    expect(await addWalletCard(db, ghost, "cw-dining-plus")).toEqual(invalid);
    expect(await removeWalletCard(db, ghost, "cw-dining-plus")).toEqual(invalid);
    expect(await listWalletCards(db, ghost)).toEqual(invalid);
    expect(await optimizeWallet(db, ghost, { amount: 100, category: "dining" })).toEqual(invalid);
    expect(await db.walletCard.count({ where: { userId: ghost } })).toBe(0);
  });
});

describe("optimizeWallet", () => {
  it("ranks the user's wallet cards with DB catalog rates, in exact cents", async () => {
    const alice = await newUser();
    for (const id of ["cw-flat-two", "cw-grocery-saver", "cw-travel-elite"])
      await addWalletCard(db, alice, id);
    const result = await optimizeWallet(db, alice, { amount: 85.5, category: "travel" });
    expect(result).toEqual({
      ok: true,
      results: [
        { cardId: "cw-travel-elite", cardName: "Travel Elite", ratePercent: 5, rewardCents: 428 },
        { cardId: "cw-flat-two", cardName: "Flat Two", ratePercent: 2, rewardCents: 171 },
        { cardId: "cw-grocery-saver", cardName: "Grocery Saver", ratePercent: 1, rewardCents: 86 },
      ],
      best: [
        { cardId: "cw-travel-elite", cardName: "Travel Elite", ratePercent: 5, rewardCents: 428 },
      ],
      isTie: false,
    });
  });

  it("reports every tied top card with a tie flag, independent of the order cards were added", async () => {
    const alice = await newUser();
    const bob = await newUser();
    const cards = ["cw-premium-dining", "cw-flat-two", "cw-dining-plus"];
    for (const id of cards) await addWalletCard(db, alice, id);
    for (const id of [...cards].reverse()) await addWalletCard(db, bob, id);

    const forAlice = await optimizeWallet(db, alice, { amount: 100, category: "dining" });
    const forBob = await optimizeWallet(db, bob, { amount: 100, category: "dining" });
    expect(forAlice).toEqual(forBob);
    if (!forAlice.ok) throw new Error(forAlice.error);
    expect(forAlice.isTie).toBe(true);
    expect(forAlice.best.map((b) => [b.cardName, b.rewardCents])).toEqual([
      ["Dining Plus", 400],
      ["Premium Dining", 400],
    ]);
    expect(forAlice.results.map((r) => r.cardId)).toEqual([
      "cw-dining-plus",
      "cw-premium-dining",
      "cw-flat-two",
    ]);
  });

  it("returns EMPTY_WALLET when the user has no cards, so the UI can show guidance", async () => {
    const alice = await newUser();
    expect(await optimizeWallet(db, alice, { amount: 100, category: "dining" })).toEqual({
      ok: false,
      error: "EMPTY_WALLET",
    });
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY, 1_000_000.01])(
    "returns INVALID_AMOUNT for %s",
    async (amount) => {
      const alice = await newUser();
      await addWalletCard(db, alice, "cw-flat-two");
      expect(await optimizeWallet(db, alice, { amount, category: "dining" })).toEqual({
        ok: false,
        error: "INVALID_AMOUNT",
      });
    },
  );

  it("returns INVALID_CATEGORY for a category outside the allowlist", async () => {
    const alice = await newUser();
    await addWalletCard(db, alice, "cw-flat-two");
    expect(await optimizeWallet(db, alice, { amount: 100, category: "gas" })).toEqual({
      ok: false,
      error: "INVALID_CATEGORY",
    });
  });
});
