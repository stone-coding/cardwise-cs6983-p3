import { describe, expect, it } from "vitest";
import { bonusProgress } from "@/lib/bonus/progress";

const TODAY = "2026-12-13";
const base = { targetSpendCents: 50_000, spentCents: 0, deadline: "2027-02-11", today: TODAY };

describe("bonusProgress: percent and remaining spend", () => {
  it("starts at 0% with the full target remaining", () => {
    expect(bonusProgress(base)).toEqual({
      ok: true,
      progress: {
        percent: 0,
        remainingCents: 50_000,
        daysRemaining: 60,
        daysOverdue: 0,
        status: "on_track",
      },
    });
  });

  it("reports exact half progress", () => {
    const result = bonusProgress({ ...base, spentCents: 25_000 });
    expect(result.ok && [result.progress.percent, result.progress.remainingCents]).toEqual([
      50, 25_000,
    ]);
  });

  it("rounds down, so 99.99% never shows as 100% before the target is met", () => {
    const result = bonusProgress({ ...base, targetSpendCents: 300_000, spentCents: 299_999 });
    expect(result.ok && result.progress).toMatchObject({
      percent: 99,
      remainingCents: 1,
      status: "on_track",
    });
  });

  it("is 100% and complete with nothing remaining when spent equals the target", () => {
    const result = bonusProgress({ ...base, spentCents: 50_000 });
    expect(result.ok && result.progress).toMatchObject({
      percent: 100,
      remainingCents: 0,
      status: "complete",
    });
  });

  it("caps at 100% and never reports negative remaining spend when spent exceeds the target", () => {
    const result = bonusProgress({ ...base, spentCents: 80_000 });
    expect(result.ok && result.progress).toMatchObject({
      percent: 100,
      remainingCents: 0,
      status: "complete",
    });
  });

  it("handles the largest allowed amounts in exact integers", () => {
    const result = bonusProgress({
      ...base,
      targetSpendCents: 100_000_000,
      spentCents: 99_999_999,
    });
    expect(result.ok && result.progress).toMatchObject({ percent: 99, remainingCents: 1 });
  });
});

describe("bonusProgress: deadline status (14-day due-soon window)", () => {
  it.each([
    ["2026-12-28", "on_track", 15],
    ["2026-12-27", "due_soon", 14],
    ["2026-12-14", "due_soon", 1],
    [TODAY, "due_soon", 0],
  ])("deadline %s is %s with %i days remaining", (deadline, status, daysRemaining) => {
    const result = bonusProgress({ ...base, deadline });
    expect(result.ok && result.progress).toMatchObject({ status, daysRemaining, daysOverdue: 0 });
  });

  it("is overdue the day after the deadline, with 0 days remaining and 1 day overdue", () => {
    const result = bonusProgress({ ...base, spentCents: 10_000, deadline: "2026-12-12" });
    expect(result.ok && result.progress).toEqual({
      percent: 20,
      remainingCents: 40_000,
      daysRemaining: 0,
      daysOverdue: 1,
      status: "overdue",
    });
  });

  it("counts overdue days across a year boundary", () => {
    const result = bonusProgress({ ...base, deadline: "2026-11-13", today: "2027-01-02" });
    expect(result.ok && result.progress).toMatchObject({ status: "overdue", daysOverdue: 50 });
  });

  it("reports complete, not overdue, when the target was met and the deadline has passed", () => {
    const result = bonusProgress({ ...base, spentCents: 50_000, deadline: "2026-12-01" });
    expect(result.ok && result.progress).toMatchObject({
      status: "complete",
      daysRemaining: 0,
      daysOverdue: 12,
    });
  });

  it("reports complete, not due soon, when the target was met close to the deadline", () => {
    const result = bonusProgress({ ...base, spentCents: 60_000, deadline: "2026-12-20" });
    expect(result.ok && result.progress.status).toBe("complete");
  });
});

describe("bonusProgress: invalid input returns error codes, never throws", () => {
  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects target %s with INVALID_TARGET",
    (targetSpendCents) => {
      expect(bonusProgress({ ...base, targetSpendCents })).toEqual({
        ok: false,
        error: "INVALID_TARGET",
      });
    },
  );

  it.each([-1, 1.5, Number.NaN, Number.NEGATIVE_INFINITY])(
    "rejects spent %s with INVALID_SPENT",
    (spentCents) => {
      expect(bonusProgress({ ...base, spentCents })).toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
    },
  );

  it.each(["2026-02-30", "", "12/31/2026"])("rejects deadline %j with INVALID_DEADLINE", (d) => {
    expect(bonusProgress({ ...base, deadline: d })).toEqual({
      ok: false,
      error: "INVALID_DEADLINE",
    });
  });

  it("rejects an invalid today with INVALID_TODAY", () => {
    expect(bonusProgress({ ...base, today: "bad" })).toEqual({
      ok: false,
      error: "INVALID_TODAY",
    });
  });

  it("checks the target first when several inputs are invalid", () => {
    expect(
      bonusProgress({ targetSpendCents: 0, spentCents: -1, deadline: "x", today: "y" }),
    ).toEqual({ ok: false, error: "INVALID_TARGET" });
  });
});
