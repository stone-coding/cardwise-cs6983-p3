import { beforeEach, describe, expect, it, vi } from "vitest";

// Server actions are public HTTP endpoints: they must authorize on every call and take the
// user id only from the session (DoD §3 A01). Security-reviewer finding #1 on #4.
const mocks = vi.hoisted(() => ({
  authorizeRequest: vi.fn(),
  addWalletCard: vi.fn(),
  removeWalletCard: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ authorizeRequest: mocks.authorizeRequest }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/wallet/repository", () => ({
  addWalletCard: mocks.addWalletCard,
  removeWalletCard: mocks.removeWalletCard,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { addCardAction, removeCardAction } = await import("@/app/wallet/actions");

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ["addCardAction", addCardAction, mocks.addWalletCard],
  ["removeCardAction", removeCardAction, mocks.removeWalletCard],
])("%s", (...[, action, repoFn]) => {
  it("returns INVALID_USER and writes nothing when unauthenticated", async () => {
    mocks.authorizeRequest.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(action("cw-dining-plus")).resolves.toEqual({ ok: false, error: "INVALID_USER" });
    expect(repoFn).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("uses the session user id, never a client-supplied one", async () => {
    mocks.authorizeRequest.mockResolvedValue({
      ok: true,
      user: { id: "session-user", role: "USER" },
    });
    repoFn.mockResolvedValue({ ok: true, cards: [] });
    await action("cw-dining-plus");
    expect(mocks.authorizeRequest).toHaveBeenCalledWith("USER");
    expect(repoFn).toHaveBeenCalledWith({ fake: "db" }, "session-user", "cw-dining-plus");
  });

  it("rejects a non-string card id before touching the database", async () => {
    mocks.authorizeRequest.mockResolvedValue({ ok: true, user: { id: "u1", role: "USER" } });
    await expect(action(42 as unknown as string)).resolves.toEqual({
      ok: false,
      error: "UNKNOWN_CARD",
    });
    expect(repoFn).not.toHaveBeenCalled();
  });

  it("does not revalidate pages when the repository rejects the change", async () => {
    mocks.authorizeRequest.mockResolvedValue({ ok: true, user: { id: "u1", role: "USER" } });
    repoFn.mockResolvedValue({ ok: false, error: "UNKNOWN_CARD" });
    await action("nope");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
