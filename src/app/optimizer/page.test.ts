import { beforeEach, describe, expect, it, vi } from "vitest";
import { RewardsOptimizer } from "@/app/rewards-optimizer";
import { findElement } from "@/test/find-element";

// /optimizer: requireUser() runs first; the optimizer only ever sees the session user's wallet (A01).
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  listWalletCards: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/wallet/repository", () => ({ listWalletCards: mocks.listWalletCards }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const { default: OptimizerPage } = await import("@/app/optimizer/page");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/optimizer page", () => {
  it("redirects anonymous users before reading any wallet", async () => {
    const interrupt = new Error("NEXT_REDIRECT");
    mocks.requireUser.mockRejectedValue(interrupt);
    await expect(OptimizerPage()).rejects.toBe(interrupt);
    expect(mocks.requireUser).toHaveBeenCalledWith("/optimizer");
    expect(mocks.listWalletCards).not.toHaveBeenCalled();
  });

  it("gives the optimizer only the session user's wallet cards", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });
    const cards = [{ id: "cw-a" }];
    mocks.listWalletCards.mockResolvedValue({ ok: true, cards });

    const optimizer = findElement(await OptimizerPage(), (e) => e.type === RewardsOptimizer);
    expect(mocks.listWalletCards).toHaveBeenCalledWith({ fake: "db" }, "u1");
    expect(optimizer?.props).toEqual({ walletCards: cards, walletHref: "/wallet" });
  });

  it("sends the user to sign in if their account no longer exists", async () => {
    mocks.requireUser.mockResolvedValue({ id: "gone", role: "USER" });
    mocks.listWalletCards.mockResolvedValue({ ok: false, error: "INVALID_USER" });
    await expect(OptimizerPage()).rejects.toThrow("NEXT_REDIRECT /signin?callbackUrl=%2Foptimizer");
  });
});
