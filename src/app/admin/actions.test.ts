import { beforeEach, describe, expect, it, vi } from "vitest";

// Admin catalog actions are public HTTP endpoints: each one authorizes ADMIN on the server
// (A01) before validating (A03) or writing anything. The repository re-checks the role in the DB.
const mocks = vi.hoisted(() => ({
  authorizeRequest: vi.fn(),
  createCard: vi.fn(),
  updateCard: vi.fn(),
  archiveCard: vi.fn(),
  restoreCard: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ authorizeRequest: mocks.authorizeRequest }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/catalog/admin-repository", () => ({
  createCard: mocks.createCard,
  updateCard: mocks.updateCard,
  archiveCard: mocks.archiveCard,
  restoreCard: mocks.restoreCard,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { archiveCardAction, createCardAction, restoreCardAction, updateCardAction } =
  await import("@/app/admin/actions");

const form = (fields: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of Array.isArray(value) ? value : [value]) data.append(key, v);
  }
  return data;
};

const CARD_FORM = {
  id: "cw-travel-max",
  name: "Travel Max",
  issuer: "Illustrative (fictional)",
  annualFee: "250",
  welcomeBonus: "",
  benefits: "Lounge access",
  asOfDate: "2026-12-13",
  rate_travel: "5",
  rate_other: "1",
};

const CARD = {
  id: "cw-travel-max",
  name: "Travel Max",
  issuer: "Illustrative (fictional)",
  annualFeeCents: 25_000,
  welcomeBonus: null,
  benefits: ["Lounge access"],
  asOfDate: "2026-12-13",
  rates: { travel: 5, other: 1 },
};

const asAdmin = () =>
  mocks.authorizeRequest.mockResolvedValue({ ok: true, user: { id: "admin-1", role: "ADMIN" } });

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ["createCardAction", createCardAction, mocks.createCard, CARD_FORM],
  ["updateCardAction", updateCardAction, mocks.updateCard, { ...CARD_FORM, cardId: CARD.id }],
  ["archiveCardAction", archiveCardAction, mocks.archiveCard, { cardId: CARD.id }],
  ["restoreCardAction", restoreCardAction, mocks.restoreCard, { cardId: CARD.id }],
])("%s authorization (AC1)", (...[, action, repoFn, fields]) => {
  it.each(["UNAUTHENTICATED", "FORBIDDEN"])(
    "returns %s and writes nothing when the caller is not an admin",
    async (error) => {
      mocks.authorizeRequest.mockResolvedValue({ ok: false, error });
      await expect(action(null, form(fields))).resolves.toEqual({ ok: false, error });
      expect(mocks.authorizeRequest).toHaveBeenCalledWith("ADMIN");
      expect(repoFn).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("passes the session admin's id to the repository", async () => {
    asAdmin();
    repoFn.mockResolvedValue({ ok: true });
    await expect(action(null, form(fields))).resolves.toEqual({ ok: true });
    expect(repoFn.mock.calls[0][1]).toBe("admin-1");
    expect(mocks.revalidatePath).toHaveBeenCalled();
  });

  it("returns the repository's error without revalidating", async () => {
    asAdmin();
    repoFn.mockResolvedValue({ ok: false, error: "NOT_FOUND" });
    await expect(action(null, form(fields))).resolves.toEqual({ ok: false, error: "NOT_FOUND" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("createCardAction and updateCardAction validation (AC2)", () => {
  beforeEach(asAdmin);

  it("creates the validated card", async () => {
    mocks.createCard.mockResolvedValue({ ok: true });
    await createCardAction(null, form(CARD_FORM));
    expect(mocks.createCard).toHaveBeenCalledWith({ fake: "db" }, "admin-1", CARD);
  });

  it("updates the card named by cardId with the validated fields", async () => {
    mocks.updateCard.mockResolvedValue({ ok: true });
    await updateCardAction(null, form({ ...CARD_FORM, cardId: CARD.id }));
    expect(mocks.updateCard).toHaveBeenCalledWith({ fake: "db" }, "admin-1", CARD.id, CARD);
  });

  it.each([
    [{ annualFee: "-95" }, "INVALID_FEE"],
    [{ rate_travel: "-1" }, "INVALID_RATE"],
    [{ rate_gas: "5" }, "INVALID_CATEGORY"],
    [{ id: "Not Kebab" }, "INVALID_ID"],
    [{ name: ["A", "B"] }, "INVALID_NAME"],
  ])("rejects %j before any write", async (override, error) => {
    const fields = { ...CARD_FORM, ...override };
    await expect(createCardAction(null, form(fields))).resolves.toEqual({ ok: false, error });
    await expect(updateCardAction(null, form({ ...fields, cardId: CARD.id }))).resolves.toEqual({
      ok: false,
      error,
    });
    expect(mocks.createCard).not.toHaveBeenCalled();
    expect(mocks.updateCard).not.toHaveBeenCalled();
  });

  it.each(["archiveCardAction", "restoreCardAction", "updateCardAction"] as const)(
    "%s returns NOT_FOUND for a missing cardId",
    async (name) => {
      const action = { archiveCardAction, restoreCardAction, updateCardAction }[name];
      await expect(
        action(null, form(name === "updateCardAction" ? CARD_FORM : {})),
      ).resolves.toEqual({
        ok: false,
        error: "NOT_FOUND",
      });
    },
  );
});
