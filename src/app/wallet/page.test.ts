import { beforeEach, describe, expect, it, vi } from "vitest";
import { WalletManager } from "@/app/wallet/wallet-manager";
import { findElement } from "@/test/find-element";

// /wallet: requireUser() runs before any wallet read, and only the session user's wallet is read (A01).
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getCatalogCards: vi.fn(),
  listWalletCards: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/catalog/repository", () => ({ getCatalogCards: mocks.getCatalogCards }));
vi.mock("@/lib/wallet/repository", () => ({ listWalletCards: mocks.listWalletCards }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/app/wallet/actions", () => ({ addCardAction: vi.fn(), removeCardAction: vi.fn() }));

const { default: WalletPage } = await import("@/app/wallet/page");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/wallet page", () => {
  it("redirects anonymous users before reading the wallet or catalog", async () => {
    const interrupt = new Error("NEXT_REDIRECT");
    mocks.requireUser.mockRejectedValue(interrupt);
    await expect(WalletPage()).rejects.toBe(interrupt);
    expect(mocks.requireUser).toHaveBeenCalledWith("/wallet");
    expect(mocks.listWalletCards).not.toHaveBeenCalled();
    expect(mocks.getCatalogCards).not.toHaveBeenCalled();
  });

  it("passes the catalog and the session user's wallet card ids to the manager", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });
    const catalog = [{ id: "cw-a" }, { id: "cw-b" }];
    mocks.getCatalogCards.mockResolvedValue(catalog);
    mocks.listWalletCards.mockResolvedValue({ ok: true, cards: [{ id: "cw-b" }] });

    const manager = findElement(await WalletPage(), (e) => e.type === WalletManager);
    expect(mocks.listWalletCards).toHaveBeenCalledWith({ fake: "db" }, "u1");
    expect(manager?.props).toMatchObject({ catalog, walletCardIds: ["cw-b"] });
  });

  it("sends the user to sign in if their account no longer exists", async () => {
    mocks.requireUser.mockResolvedValue({ id: "gone", role: "USER" });
    mocks.getCatalogCards.mockResolvedValue([]);
    mocks.listWalletCards.mockResolvedValue({ ok: false, error: "INVALID_USER" });
    await expect(WalletPage()).rejects.toThrow("NEXT_REDIRECT /signin?callbackUrl=%2Fwallet");
  });
});
