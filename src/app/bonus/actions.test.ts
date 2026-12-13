import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Server actions are public HTTP endpoints: they must authorize on every call, take the user id
// only from the session, and validate every field on the server (DoD §3 A01, A03).
const mocks = vi.hoisted(() => ({
  authorizeRequest: vi.fn(),
  createTracker: vi.fn(),
  updateTrackerSpent: vi.fn(),
  deleteTracker: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ authorizeRequest: mocks.authorizeRequest }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/bonus/repository", () => ({
  createTracker: mocks.createTracker,
  updateTrackerSpent: mocks.updateTrackerSpent,
  deleteTracker: mocks.deleteTracker,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { createTrackerAction, deleteTrackerAction, updateSpentAction } =
  await import("@/app/bonus/actions");

const SESSION_USER = { ok: true, user: { id: "session-user", role: "USER" } };
const FIELDS = {
  label: "Travel Elite SUB",
  targetSpend: "4000",
  spent: "250.75",
  deadline: "2027-03-13",
  cardId: "cw-travel-elite",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T23:30:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const calls = [
  ["createTrackerAction", () => createTrackerAction(FIELDS), mocks.createTracker],
  ["updateSpentAction", () => updateSpentAction("t1", "100"), mocks.updateTrackerSpent],
  ["deleteTrackerAction", () => deleteTrackerAction("t1"), mocks.deleteTracker],
] as const;

describe.each(calls)("%s: authorization (A01)", (_name, call, repoFn) => {
  it.each([
    { ok: false, error: "UNAUTHENTICATED" },
    { ok: false, error: "FORBIDDEN" },
  ])("returns INVALID_USER and writes nothing when authorization fails (%j)", async (denied) => {
    mocks.authorizeRequest.mockResolvedValue(denied);
    await expect(call()).resolves.toEqual({ ok: false, error: "INVALID_USER" });
    expect(mocks.authorizeRequest).toHaveBeenCalledWith("USER");
    expect(repoFn).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("revalidates /bonus only after a successful write", async () => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
    repoFn.mockResolvedValue({ ok: true, tracker: {} });
    await expect(call()).resolves.toEqual({ ok: true });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/bonus");
  });

  it("does not revalidate when the repository rejects the change", async () => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
    repoFn.mockResolvedValue({ ok: false, error: "NOT_FOUND" });
    await expect(call()).resolves.toEqual({ ok: false, error: "NOT_FOUND" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("createTrackerAction", () => {
  beforeEach(() => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
    mocks.createTracker.mockResolvedValue({ ok: true, tracker: {} });
  });

  it("passes the session user id and the parsed cents to the repository", async () => {
    await createTrackerAction({ ...FIELDS, userId: "attacker-chosen" });
    expect(mocks.createTracker).toHaveBeenCalledWith({ fake: "db" }, "session-user", {
      label: "Travel Elite SUB",
      targetSpendCents: 400_000,
      spentCents: 25_075,
      deadline: "2027-03-13",
      cardId: "cw-travel-elite",
    });
  });

  it("uses the server's UTC date as today: yesterday's deadline is rejected", async () => {
    await expect(createTrackerAction({ ...FIELDS, deadline: "2026-12-12" })).resolves.toEqual({
      ok: false,
      error: "DEADLINE_IN_PAST",
    });
    expect(mocks.createTracker).not.toHaveBeenCalled();
  });

  it("accepts a deadline of today (UTC)", async () => {
    await expect(createTrackerAction({ ...FIELDS, deadline: "2026-12-13" })).resolves.toEqual({
      ok: true,
    });
  });

  it.each([
    [{ ...FIELDS, targetSpend: "0" }, "INVALID_TARGET"],
    [{ ...FIELDS, spent: "-1" }, "INVALID_SPENT"],
    [{ ...FIELDS, label: "" }, "INVALID_LABEL"],
    [{ ...FIELDS, deadline: "2026-02-30" }, "INVALID_DEADLINE"],
  ])("rejects invalid input %j before touching the database", async (fields, error) => {
    await expect(createTrackerAction(fields)).resolves.toEqual({ ok: false, error });
    expect(mocks.createTracker).not.toHaveBeenCalled();
  });

  it.each([null, undefined, "label=x", 42, ["x"]])(
    "rejects a non-object payload %j before touching the database",
    async (payload) => {
      await expect(createTrackerAction(payload)).resolves.toEqual({
        ok: false,
        error: "INVALID_LABEL",
      });
      expect(mocks.createTracker).not.toHaveBeenCalled();
    },
  );

  it("passes repository errors through (LIMIT_REACHED, UNKNOWN_CARD)", async () => {
    mocks.createTracker.mockResolvedValueOnce({ ok: false, error: "LIMIT_REACHED" });
    await expect(createTrackerAction(FIELDS)).resolves.toEqual({
      ok: false,
      error: "LIMIT_REACHED",
    });
    mocks.createTracker.mockResolvedValueOnce({ ok: false, error: "UNKNOWN_CARD" });
    await expect(createTrackerAction(FIELDS)).resolves.toEqual({
      ok: false,
      error: "UNKNOWN_CARD",
    });
  });
});

describe("updateSpentAction", () => {
  beforeEach(() => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
    mocks.updateTrackerSpent.mockResolvedValue({ ok: true });
  });

  it("sets the new total in cents for the session user's tracker", async () => {
    await updateSpentAction("tracker-1", "1234.56");
    expect(mocks.updateTrackerSpent).toHaveBeenCalledWith(
      { fake: "db" },
      "session-user",
      "tracker-1",
      123_456,
    );
  });

  it.each(["", "  ", "-1", "abc", "1e3", 5, null])(
    "rejects spent %j with INVALID_SPENT before touching the database",
    async (spent) => {
      await expect(updateSpentAction("tracker-1", spent)).resolves.toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
      expect(mocks.updateTrackerSpent).not.toHaveBeenCalled();
    },
  );
});

describe.each([
  ["updateSpentAction", (id: unknown) => updateSpentAction(id, "100"), mocks.updateTrackerSpent],
  ["deleteTrackerAction", (id: unknown) => deleteTrackerAction(id), mocks.deleteTracker],
] as const)("%s: tracker id validation", (_name, call, repoFn) => {
  beforeEach(() => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
  });

  it.each([42, null, undefined, ["t1"], { id: "t1" }, "", "   ", "x".repeat(65)])(
    "returns NOT_FOUND for tracker id %j before touching the database",
    async (trackerId) => {
      await expect(call(trackerId)).resolves.toEqual({ ok: false, error: "NOT_FOUND" });
      expect(repoFn).not.toHaveBeenCalled();
    },
  );
});

describe("deleteTrackerAction", () => {
  it("deletes by the session user id and the given tracker id", async () => {
    mocks.authorizeRequest.mockResolvedValue(SESSION_USER);
    mocks.deleteTracker.mockResolvedValue({ ok: true });
    await deleteTrackerAction("tracker-1");
    expect(mocks.deleteTracker).toHaveBeenCalledWith({ fake: "db" }, "session-user", "tracker-1");
  });
});
