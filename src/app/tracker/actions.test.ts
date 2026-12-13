import { beforeEach, describe, expect, it, vi } from "vitest";

// Server actions are public HTTP endpoints: they authorize on every call and take the owner
// only from the session (DoD §3 A01), and they validate every field server-side (A03).
const mocks = vi.hoisted(() => ({
  authorizeRequest: vi.fn(),
  createTracker: vi.fn(),
  updateTrackerSpent: vi.fn(),
  deleteTracker: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ authorizeRequest: mocks.authorizeRequest }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/tracker/repository", () => ({
  createTracker: mocks.createTracker,
  updateTrackerSpent: mocks.updateTrackerSpent,
  deleteTracker: mocks.deleteTracker,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { createTrackerAction, deleteTrackerAction, updateSpentAction } =
  await import("@/app/tracker/actions");

const form = (fields: Record<string, string | Blob>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
};

const CREATE = {
  label: "Dining Plus bonus",
  targetSpend: "4000",
  spent: "250",
  deadline: "2027-03-01",
  card: "cw-dining-plus",
};

const signedIn = () =>
  mocks.authorizeRequest.mockResolvedValue({
    ok: true,
    user: { id: "session-user", role: "USER" },
  });

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ["createTrackerAction", createTrackerAction, mocks.createTracker, CREATE],
  [
    "updateSpentAction",
    updateSpentAction,
    mocks.updateTrackerSpent,
    { trackerId: "t1", spent: "10" },
  ],
  ["deleteTrackerAction", deleteTrackerAction, mocks.deleteTracker, { trackerId: "t1" }],
])("%s authorization", (...[, action, repoFn, fields]) => {
  it("returns INVALID_USER and writes nothing when unauthenticated", async () => {
    mocks.authorizeRequest.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(action(null, form(fields))).resolves.toEqual({ ok: false, error: "INVALID_USER" });
    expect(repoFn).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("uses the session user id and ignores a client-supplied userId field", async () => {
    signedIn();
    repoFn.mockResolvedValue({ ok: true });
    await action(null, form({ ...fields, userId: "victim" }));
    expect(mocks.authorizeRequest).toHaveBeenCalledWith("USER");
    expect(repoFn.mock.calls[0][1]).toBe("session-user");
    expect(JSON.stringify(repoFn.mock.calls[0])).not.toContain("victim");
  });

  it("does not revalidate when the repository rejects the change", async () => {
    signedIn();
    repoFn.mockResolvedValue({ ok: false, error: "NOT_FOUND" });
    await action(null, form(fields));
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("createTrackerAction", () => {
  beforeEach(signedIn);

  it("creates a validated tracker in cents and revalidates /tracker", async () => {
    mocks.createTracker.mockResolvedValue({ ok: true, tracker: { id: "t1" } });
    await expect(createTrackerAction(null, form(CREATE))).resolves.toEqual({ ok: true });
    expect(mocks.createTracker).toHaveBeenCalledWith({ fake: "db" }, "session-user", {
      label: "Dining Plus bonus",
      targetSpendCents: 400_000,
      spentCents: 25_000,
      deadline: "2027-03-01",
      cardProductId: "cw-dining-plus",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/tracker");
  });

  it("treats an empty card choice as no card", async () => {
    mocks.createTracker.mockResolvedValue({ ok: true, tracker: { id: "t1" } });
    await createTrackerAction(null, form({ ...CREATE, card: "" }));
    expect(mocks.createTracker.mock.calls[0][2].cardProductId).toBeNull();
  });

  it.each([
    [{ targetSpend: "0" }, "INVALID_TARGET"],
    [{ targetSpend: "-5" }, "INVALID_TARGET"],
    [{ spent: "-1" }, "INVALID_SPENT"],
    [{ deadline: "2027-02-30" }, "INVALID_DATE"],
    [{ label: " " }, "INVALID_LABEL"],
  ])("rejects invalid input %j before touching the database", async (override, error) => {
    await expect(createTrackerAction(null, form({ ...CREATE, ...override }))).resolves.toEqual({
      ok: false,
      error,
    });
    expect(mocks.createTracker).not.toHaveBeenCalled();
  });

  it("rejects an uploaded file in place of a text field", async () => {
    const result = await createTrackerAction(
      null,
      form({ ...CREATE, targetSpend: new Blob(["4000"]) }),
    );
    expect(result).toEqual({ ok: false, error: "INVALID_TARGET" });
    expect(mocks.createTracker).not.toHaveBeenCalled();
  });
});

describe("updateSpentAction", () => {
  beforeEach(signedIn);

  it("updates the amount spent in cents and revalidates /tracker", async () => {
    mocks.updateTrackerSpent.mockResolvedValue({ ok: true, tracker: { id: "t1" } });
    await expect(
      updateSpentAction(null, form({ trackerId: "t1", spent: "1234.56" })),
    ).resolves.toEqual({ ok: true });
    expect(mocks.updateTrackerSpent).toHaveBeenCalledWith(
      { fake: "db" },
      "session-user",
      "t1",
      123_456,
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/tracker");
  });

  it.each(["-1", "abc", "", "1e3", "1000000.01"])(
    "rejects an invalid amount (%j) before touching the database",
    async (spent) => {
      await expect(updateSpentAction(null, form({ trackerId: "t1", spent }))).resolves.toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
      expect(mocks.updateTrackerSpent).not.toHaveBeenCalled();
    },
  );

  it("rejects a missing tracker id as NOT_FOUND", async () => {
    await expect(updateSpentAction(null, form({ spent: "1" }))).resolves.toEqual({
      ok: false,
      error: "NOT_FOUND",
    });
    expect(mocks.updateTrackerSpent).not.toHaveBeenCalled();
  });
});

describe("deleteTrackerAction", () => {
  beforeEach(signedIn);

  it("deletes the tracker and revalidates /tracker", async () => {
    mocks.deleteTracker.mockResolvedValue({ ok: true });
    await expect(deleteTrackerAction(null, form({ trackerId: "t1" }))).resolves.toEqual({
      ok: true,
    });
    expect(mocks.deleteTracker).toHaveBeenCalledWith({ fake: "db" }, "session-user", "t1");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/tracker");
  });
});
