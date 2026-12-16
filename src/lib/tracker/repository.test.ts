import { describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db";
import { createTracker } from "./repository";

/**
 * Security-review hardening ported from #70 (A03): a card id must be a short kebab-case catalog
 * id before it reaches the database. Malformed ids already end as UNKNOWN_CARD against a real
 * DB, so this unit test uses a fake client to prove they are rejected WITHOUT a lookup.
 */
function fakeDb() {
  const findUnique = vi.fn().mockResolvedValue(null);
  const transaction = vi.fn();
  const db = { cardProduct: { findUnique }, $transaction: transaction } as unknown as Db;
  return { db, findUnique, transaction };
}

const INPUT = {
  label: "Dining Plus bonus",
  targetSpendCents: 400_000,
  spentCents: 25_050,
  deadline: "2027-03-01",
};

describe("createTracker: card id format check before any DB lookup (security review, #70)", () => {
  it.each([
    { name: "65 characters", id: "x".repeat(65) },
    { name: "upper case", id: "CW-TRAVEL-ELITE" },
    { name: "a space", id: "cw travel" },
    { name: "an underscore", id: "cw_travel" },
    { name: "markup", id: "<script>" },
    { name: "a non-ASCII letter", id: "cw-\u00E9" },
  ])("rejects a card id with $name as UNKNOWN_CARD without querying", async ({ id }) => {
    const { db, findUnique, transaction } = fakeDb();
    await expect(createTracker(db, "user-1", { ...INPUT, cardProductId: id })).resolves.toEqual({
      ok: false,
      error: "UNKNOWN_CARD",
    });
    expect(findUnique).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it("still looks up a well-formed id (an unknown one is UNKNOWN_CARD from the catalog)", async () => {
    const { db, findUnique } = fakeDb();
    await expect(
      createTracker(db, "user-1", { ...INPUT, cardProductId: "cw-not-a-card" }),
    ).resolves.toEqual({ ok: false, error: "UNKNOWN_CARD" });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: "cw-not-a-card" },
      select: { id: true },
    });
  });
});
