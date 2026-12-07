import { describe, expect, it } from "vitest";
import { addCard, createWallet, getWalletCardIds, removeCard } from "@/lib/wallet/wallet";
import type { Wallet } from "@/lib/wallet/types";
import type { CardProduct } from "@/lib/rewards/types";

const ALICE = "user-alice";
const BOB = "user-bob";

function wallet(userId: string, cardIds: string[] = []): Wallet {
  return { userId, cardIds };
}

function okWallet(result: ReturnType<typeof addCard>): Wallet {
  if (!result.ok) throw new Error(`expected ok result, got ${result.error}`);
  return result.wallet;
}

describe("createWallet", () => {
  it("creates an empty wallet owned by the user", () => {
    expect(createWallet(ALICE)).toEqual({ ok: true, wallet: { userId: ALICE, cardIds: [] } });
  });

  it.each(["", "   "])("rejects a blank user id (%j)", (userId) => {
    expect(createWallet(userId)).toEqual({ ok: false, error: "INVALID_USER" });
  });
});

describe("addCard — catalog allowlist (A03)", () => {
  it("adds a catalog card to the owner's wallet", () => {
    const result = okWallet(addCard(wallet(ALICE), ALICE, "cw-dining-plus"));
    expect(result.cardIds).toEqual(["cw-dining-plus"]);
  });

  it("keeps insertion order when adding several cards", () => {
    let w = okWallet(addCard(wallet(ALICE), ALICE, "cw-flat-two"));
    w = okWallet(addCard(w, ALICE, "cw-dining-plus"));
    expect(w.cardIds).toEqual(["cw-flat-two", "cw-dining-plus"]);
  });

  it.each(["cw-unknown", "", "CW-DINING-PLUS", "cw-dining-plus ", "<script>"])(
    "rejects a card id that is not in the catalog (%j)",
    (cardId) => {
      expect(addCard(wallet(ALICE), ALICE, cardId)).toEqual({ ok: false, error: "UNKNOWN_CARD" });
    },
  );

  it("treats adding a card already in the wallet as a no-op", () => {
    const result = okWallet(addCard(wallet(ALICE, ["cw-flat-two"]), ALICE, "cw-flat-two"));
    expect(result.cardIds).toEqual(["cw-flat-two"]);
  });

  it("validates against the catalog it is given", () => {
    const catalog: CardProduct[] = [{ id: "cw-test-only", name: "Test Only", rates: { other: 1 } }];
    expect(okWallet(addCard(wallet(ALICE), ALICE, "cw-test-only", catalog)).cardIds).toEqual([
      "cw-test-only",
    ]);
    expect(addCard(wallet(ALICE), ALICE, "cw-dining-plus", catalog)).toEqual({
      ok: false,
      error: "UNKNOWN_CARD",
    });
  });

  it("does not mutate the input wallet", () => {
    const original = wallet(ALICE, ["cw-flat-two"]);
    addCard(original, ALICE, "cw-dining-plus");
    expect(original.cardIds).toEqual(["cw-flat-two"]);
  });
});

describe("removeCard", () => {
  it("removes a card from the owner's wallet", () => {
    const result = removeCard(
      wallet(ALICE, ["cw-flat-two", "cw-dining-plus"]),
      ALICE,
      "cw-flat-two",
    );
    expect(result).toEqual({ ok: true, wallet: { userId: ALICE, cardIds: ["cw-dining-plus"] } });
  });

  it("treats removing a card that is not in the wallet as a no-op", () => {
    const result = removeCard(wallet(ALICE, ["cw-flat-two"]), ALICE, "cw-dining-plus");
    expect(result).toEqual({ ok: true, wallet: { userId: ALICE, cardIds: ["cw-flat-two"] } });
  });

  it("can remove a card that is no longer in the catalog", () => {
    const result = removeCard(wallet(ALICE, ["cw-retired-card"]), ALICE, "cw-retired-card");
    expect(result).toEqual({ ok: true, wallet: { userId: ALICE, cardIds: [] } });
  });

  it("does not mutate the input wallet", () => {
    const original = wallet(ALICE, ["cw-flat-two"]);
    removeCard(original, ALICE, "cw-flat-two");
    expect(original.cardIds).toEqual(["cw-flat-two"]);
  });
});

describe("ownership — another user's wallet is never used or visible (A01)", () => {
  const alicesWallet = wallet(ALICE, ["cw-dining-plus"]);

  it("lets the owner read their card ids", () => {
    expect(getWalletCardIds(alicesWallet, ALICE)).toEqual({
      ok: true,
      cardIds: ["cw-dining-plus"],
    });
  });

  it("forbids another user from reading the wallet", () => {
    expect(getWalletCardIds(alicesWallet, BOB)).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("forbids another user from adding a card", () => {
    expect(addCard(alicesWallet, BOB, "cw-flat-two")).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("forbids another user from removing a card", () => {
    expect(removeCard(alicesWallet, BOB, "cw-dining-plus")).toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
  });

  it.each(["", "   "])("forbids a blank requester id (%j)", (requesterId) => {
    expect(getWalletCardIds(alicesWallet, requesterId)).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("checks ownership before validating the card id", () => {
    expect(addCard(alicesWallet, BOB, "cw-unknown")).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("returns a copy so callers cannot mutate the stored wallet", () => {
    const result = getWalletCardIds(alicesWallet, ALICE);
    if (!result.ok) throw new Error("expected ok");
    result.cardIds.push("cw-flat-two");
    expect(alicesWallet.cardIds).toEqual(["cw-dining-plus"]);
  });
});
