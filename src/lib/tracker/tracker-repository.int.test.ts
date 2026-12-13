import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedCatalog } from "@/lib/catalog/seed";
import { createPrismaClient, type Db } from "@/lib/db";
import {
  createTracker,
  deleteTracker,
  listTrackers,
  MAX_TRACKERS_PER_USER,
  updateTrackerSpent,
} from "@/lib/tracker/repository";

/**
 * Persistent, user-scoped welcome-bonus trackers (#20, AC4 / OWASP A01).
 * Every function takes the AUTHENTICATED user's id (from `requireUser()` / `authorizeRequest()`),
 * never a client-chosen owner. Another user's tracker id behaves exactly like a missing one.
 */
let db: Db;
const createdUserIds: string[] = [];

async function newUser(): Promise<string> {
  const user = await db.user.create({ data: { email: `tracker-${randomUUID()}@test.invalid` } });
  createdUserIds.push(user.id);
  return user.id;
}

const INPUT = {
  label: "Dining Plus bonus",
  targetSpendCents: 400_000,
  spentCents: 25_050,
  deadline: "2027-03-01",
};

async function created(userId: string, input: Parameters<typeof createTracker>[2] = INPUT) {
  const result = await createTracker(db, userId, input);
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return result.tracker;
}

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db);
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await db.$disconnect();
});

describe("createTracker", () => {
  it("persists a tracker for the user, readable from a new client (a new session)", async () => {
    const alice = await newUser();
    const tracker = await created(alice, { ...INPUT, cardProductId: "cw-dining-plus" });
    expect(tracker).toMatchObject({ ...INPUT, cardProductId: "cw-dining-plus" });
    expect(tracker.id).toEqual(expect.any(String));

    const otherSession = createPrismaClient(process.env.DATABASE_URL!);
    try {
      expect(await listTrackers(otherSession, alice)).toEqual([tracker]);
    } finally {
      await otherSession.$disconnect();
    }
  });

  it("allows a tracker without a card", async () => {
    const alice = await newUser();
    expect((await created(alice)).cardProductId).toBeNull();
  });

  it("rejects a card id that is not in the catalog", async () => {
    const alice = await newUser();
    await expect(
      createTracker(db, alice, { ...INPUT, cardProductId: "cw-not-a-card" }),
    ).resolves.toEqual({ ok: false, error: "UNKNOWN_CARD" });
    expect(await listTrackers(db, alice)).toEqual([]);
  });

  it.each(["", "   ", "no-such-user"])("rejects a blank or unknown user id (%j)", async (id) => {
    await expect(createTracker(db, id, INPUT)).resolves.toEqual({
      ok: false,
      error: "INVALID_USER",
    });
  });

  it(`stops at ${MAX_TRACKERS_PER_USER} trackers per user`, async () => {
    const alice = await newUser();
    for (let i = 0; i < MAX_TRACKERS_PER_USER; i++) await created(alice);
    await expect(createTracker(db, alice, INPUT)).resolves.toEqual({
      ok: false,
      error: "LIMIT_REACHED",
    });
  });
});

describe("createTracker under concurrency (security-review finding 1)", () => {
  it("never exceeds the per-user limit when creates race", async () => {
    const alice = await newUser();
    for (let i = 0; i < MAX_TRACKERS_PER_USER - 1; i++) await created(alice);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => createTracker(db, alice, INPUT)),
    );

    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.error === "LIMIT_REACHED")).toHaveLength(4);
    expect(await db.bonusTracker.count({ where: { userId: alice } })).toBe(MAX_TRACKERS_PER_USER);
  });
});

describe("listTrackers", () => {
  it("returns only the user's own trackers, soonest deadline first", async () => {
    const alice = await newUser();
    const bob = await newUser();
    const later = await created(alice, { ...INPUT, label: "Later", deadline: "2027-06-01" });
    const sooner = await created(alice, { ...INPUT, label: "Sooner", deadline: "2027-01-15" });
    await created(bob, { ...INPUT, label: "Bob's" });

    expect((await listTrackers(db, alice)).map((t) => t.id)).toEqual([sooner.id, later.id]);
    expect((await listTrackers(db, bob)).map((t) => t.label)).toEqual(["Bob's"]);
  });
});

describe("updateTrackerSpent", () => {
  it("updates the owner's amount spent; spending above the target is stored as entered", async () => {
    const alice = await newUser();
    const tracker = await created(alice);
    await expect(updateTrackerSpent(db, alice, tracker.id, 950_000)).resolves.toEqual({
      ok: true,
      tracker: { ...tracker, spentCents: 950_000 },
    });
  });

  it("denies another user's tracker as NOT_FOUND and leaves it unchanged (IDOR)", async () => {
    const alice = await newUser();
    const mallory = await newUser();
    const tracker = await created(alice);

    await expect(updateTrackerSpent(db, mallory, tracker.id, 0)).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(await listTrackers(db, alice)).toEqual([tracker]);
  });

  it("returns NOT_FOUND for a tracker id that does not exist", async () => {
    const alice = await newUser();
    await expect(updateTrackerSpent(db, alice, "missing", 100)).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
  });

  it.each([-1, 1.5, Number.NaN, 100_000_001])(
    "rejects an invalid amount in cents (%s)",
    async (cents) => {
      const alice = await newUser();
      const tracker = await created(alice);
      await expect(updateTrackerSpent(db, alice, tracker.id, cents)).resolves.toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
    },
  );
});

describe("deleteTracker", () => {
  it("deletes the owner's tracker", async () => {
    const alice = await newUser();
    const tracker = await created(alice);
    await expect(deleteTracker(db, alice, tracker.id)).resolves.toEqual({ ok: true });
    expect(await listTrackers(db, alice)).toEqual([]);
  });

  it("denies another user's tracker as NOT_FOUND and keeps it (IDOR)", async () => {
    const alice = await newUser();
    const mallory = await newUser();
    const tracker = await created(alice);
    await expect(deleteTracker(db, mallory, tracker.id)).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(await listTrackers(db, alice)).toEqual([tracker]);
  });
});

describe("database constraints (defense in depth)", () => {
  it("rejects a zero target even if the application validator is bypassed", async () => {
    const alice = await newUser();
    await expect(
      db.bonusTracker.create({
        data: {
          userId: alice,
          label: "x",
          targetSpendCents: 0,
          deadline: new Date("2027-01-01T00:00:00Z"),
        },
      }),
    ).rejects.toThrow();
  });
});
