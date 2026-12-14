import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedCatalog } from "@/lib/catalog/seed";
import { createPrismaClient, type Db } from "@/lib/db";
import {
  MAX_TRACKERS_PER_USER,
  createTracker,
  deleteTracker,
  listTrackers,
  updateTrackerSpent,
} from "@/lib/bonus/repository";
import type { TrackerInput } from "@/lib/bonus/types";

/**
 * Persistent, user-scoped welcome-bonus trackers (#20). Every function takes the AUTHENTICATED
 * user's id (from `authorizeRequest` / `requireUser`), never a client-chosen target id. Tracker
 * ids DO come from the client, so every write is scoped by `{ id, userId }` (IDOR, A01).
 * Each test creates its own users with random emails and deletes only those users afterwards.
 */
let db: Db;
const createdUserIds: string[] = [];

const input: TrackerInput = {
  label: "Travel Elite SUB",
  targetSpendCents: 400_000,
  spentCents: 25_075,
  deadline: "2027-03-13",
  cardId: "cw-travel-elite",
};

async function newUser(): Promise<string> {
  const user = await db.user.create({ data: { email: `bonus-${randomUUID()}@test.invalid` } });
  createdUserIds.push(user.id);
  return user.id;
}

async function created(userId: string, overrides: Partial<TrackerInput> = {}): Promise<string> {
  const result = await createTracker(db, userId, { ...input, ...overrides });
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return result.tracker.id;
}

const rowCount = (userId: string) => db.bonusTracker.count({ where: { userId } });

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db);
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await db.$disconnect();
});

describe("createTracker", () => {
  it("persists the tracker so a new Prisma client (a new session) still sees it", async () => {
    const alice = await newUser();
    const result = await createTracker(db, alice, input);
    if (!result.ok) throw new Error(result.error);
    expect(result.tracker).toEqual({
      id: expect.any(String),
      label: "Travel Elite SUB",
      cardProductId: "cw-travel-elite",
      cardName: "Travel Elite",
      targetSpendCents: 400_000,
      spentCents: 25_075,
      deadline: "2027-03-13",
    });

    const otherSession = createPrismaClient(process.env.DATABASE_URL!);
    try {
      expect(await listTrackers(otherSession, alice)).toEqual({
        ok: true,
        trackers: [result.tracker],
      });
    } finally {
      await otherSession.$disconnect();
    }
  });

  it("creates a tracker without a card", async () => {
    const alice = await newUser();
    const result = await createTracker(db, alice, { ...input, cardId: null });
    expect(result.ok && [result.tracker.cardProductId, result.tracker.cardName]).toEqual([
      null,
      null,
    ]);
  });

  it.each(["cw-unknown", "CW-TRAVEL-ELITE", "<script>"])(
    "rejects card id %j that is not in the DB catalog and writes nothing",
    async (cardId) => {
      const alice = await newUser();
      expect(await createTracker(db, alice, { ...input, cardId })).toEqual({
        ok: false,
        error: "UNKNOWN_CARD",
      });
      expect(await rowCount(alice)).toBe(0);
    },
  );

  it("stores the deadline as a calendar date with no timezone shift", async () => {
    const alice = await newUser();
    const id = await created(alice, { deadline: "2027-01-01" });
    const row = await db.bonusTracker.findUniqueOrThrow({ where: { id } });
    expect(row.deadline.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it(`allows ${MAX_TRACKERS_PER_USER} trackers and rejects the next one with LIMIT_REACHED`, async () => {
    expect(MAX_TRACKERS_PER_USER).toBe(20);
    const alice = await newUser();
    await db.bonusTracker.createMany({
      data: Array.from({ length: 19 }, (_, i) => ({
        userId: alice,
        label: `Bulk ${i}`,
        targetSpendCents: 100,
        deadline: new Date("2027-01-01T00:00:00Z"),
      })),
    });
    expect((await createTracker(db, alice, input)).ok).toBe(true);
    expect(await rowCount(alice)).toBe(20);
    expect(await createTracker(db, alice, input)).toEqual({ ok: false, error: "LIMIT_REACHED" });
    expect(await rowCount(alice)).toBe(20);
  });

  it("counts the limit per user: another user's trackers do not count", async () => {
    const alice = await newUser();
    const bob = await newUser();
    await db.bonusTracker.createMany({
      data: Array.from({ length: 20 }, (_, i) => ({
        userId: alice,
        label: `Bulk ${i}`,
        targetSpendCents: 100,
        deadline: new Date("2027-01-01T00:00:00Z"),
      })),
    });
    expect((await createTracker(db, bob, input)).ok).toBe(true);
  });
});

describe("listTrackers", () => {
  it("returns an empty list for a new user", async () => {
    const alice = await newUser();
    expect(await listTrackers(db, alice)).toEqual({ ok: true, trackers: [] });
  });

  it("sorts by deadline, then label, independent of insertion order", async () => {
    const alice = await newUser();
    await created(alice, { label: "Late", deadline: "2027-06-01" });
    await created(alice, { label: "Beta", deadline: "2027-02-01" });
    await created(alice, { label: "Alpha", deadline: "2027-02-01" });
    const result = await listTrackers(db, alice);
    expect(result.ok && result.trackers.map((t) => t.label)).toEqual(["Alpha", "Beta", "Late"]);
  });
});

describe("updateTrackerSpent", () => {
  it("persists the new spent total (a total, not an increment)", async () => {
    const alice = await newUser();
    const id = await created(alice);
    expect(await updateTrackerSpent(db, alice, id, 500_000)).toEqual({ ok: true });
    expect(await updateTrackerSpent(db, alice, id, 123_456)).toEqual({ ok: true });
    const row = await db.bonusTracker.findUniqueOrThrow({ where: { id } });
    expect(row.spentCents).toBe(123_456);
  });

  it.each([-1, 1.5, Number.NaN, 100_000_001])(
    "rejects spent %s with INVALID_SPENT and leaves the row unchanged",
    async (spentCents) => {
      const alice = await newUser();
      const id = await created(alice);
      expect(await updateTrackerSpent(db, alice, id, spentCents)).toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
      expect((await db.bonusTracker.findUniqueOrThrow({ where: { id } })).spentCents).toBe(25_075);
    },
  );

  it.each(["", "does-not-exist", randomUUID()])(
    "returns NOT_FOUND for unknown tracker id %j",
    async (trackerId) => {
      const alice = await newUser();
      expect(await updateTrackerSpent(db, alice, trackerId, 100)).toEqual({
        ok: false,
        error: "NOT_FOUND",
      });
    },
  );
});

describe("deleteTracker", () => {
  it("removes the tracker", async () => {
    const alice = await newUser();
    const keep = await created(alice, { label: "Keep" });
    const drop = await created(alice, { label: "Drop" });
    expect(await deleteTracker(db, alice, drop)).toEqual({ ok: true });
    const result = await listTrackers(db, alice);
    expect(result.ok && result.trackers.map((t) => t.id)).toEqual([keep]);
  });

  it("returns NOT_FOUND when the tracker was already deleted", async () => {
    const alice = await newUser();
    const id = await created(alice);
    await deleteTracker(db, alice, id);
    expect(await deleteTracker(db, alice, id)).toEqual({ ok: false, error: "NOT_FOUND" });
  });
});

describe("IDOR: trackers are scoped to the authenticated user (A01)", () => {
  it("user B cannot list, update or delete user A's tracker, even with its real id", async () => {
    const alice = await newUser();
    const bob = await newUser();
    const aliceTracker = await created(alice);

    expect(await listTrackers(db, bob)).toEqual({ ok: true, trackers: [] });
    expect(await updateTrackerSpent(db, bob, aliceTracker, 0)).toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(await deleteTracker(db, bob, aliceTracker)).toEqual({ ok: false, error: "NOT_FOUND" });

    const row = await db.bonusTracker.findUniqueOrThrow({ where: { id: aliceTracker } });
    expect([row.userId, row.spentCents]).toEqual([alice, 25_075]);
  });

  it("gives the same NOT_FOUND for another user's id and a nonexistent id (no existence oracle)", async () => {
    const alice = await newUser();
    const bob = await newUser();
    const aliceTracker = await created(alice);
    expect(await deleteTracker(db, bob, aliceTracker)).toEqual(
      await deleteTracker(db, bob, `missing-${randomUUID()}`),
    );
  });
});

describe("admins get no access to other users' trackers (A01, security-review finding 3)", () => {
  it("an ADMIN cannot list, update or delete another user's tracker", async () => {
    const alice = await newUser();
    const admin = await db.user.create({
      data: { email: `bonus-admin-${randomUUID()}@test.invalid`, role: "ADMIN" },
    });
    createdUserIds.push(admin.id);
    const aliceTracker = await created(alice);

    expect(await listTrackers(db, admin.id)).toEqual({ ok: true, trackers: [] });
    expect(await updateTrackerSpent(db, admin.id, aliceTracker, 0)).toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(await deleteTracker(db, admin.id, aliceTracker)).toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    const row = await db.bonusTracker.findUniqueOrThrow({ where: { id: aliceTracker } });
    expect(row.spentCents).toBe(25_075);
  });
});

describe("invalid user id", () => {
  it.each(["", "   ", `ghost-${randomUUID()}`])(
    "returns INVALID_USER from every function for %j and writes nothing",
    async (userId) => {
      const alice = await newUser();
      const aliceTracker = await created(alice);
      const invalid = { ok: false, error: "INVALID_USER" };
      expect(await listTrackers(db, userId)).toEqual(invalid);
      expect(await createTracker(db, userId, input)).toEqual(invalid);
      expect(await updateTrackerSpent(db, userId, aliceTracker, 0)).toEqual(invalid);
      expect(await deleteTracker(db, userId, aliceTracker)).toEqual(invalid);
      expect(await db.bonusTracker.count({ where: { userId } })).toBe(0);
      expect(await rowCount(alice)).toBe(1);
    },
  );
});
