import { describe, expect, it } from "vitest";
import { DUE_SOON_DAYS, parseTrackerInput, trackerProgress } from "./tracker";

/**
 * Welcome Bonus Tracker (#20), pure logic. Money is in integer cents and dates are ISO
 * calendar dates (YYYY-MM-DD), so results never depend on the server's time zone.
 */
const TODAY = "2026-12-13";

const tracker = (targetSpendCents: number, spentCents: number, deadline: string) => ({
  targetSpendCents,
  spentCents,
  deadline,
});

describe("trackerProgress: progress and remaining spend (AC1)", () => {
  it("reports partial progress as a whole-number percentage, rounded down", () => {
    // $1,234.56 of $4,000 = 30.864% → 30
    expect(trackerProgress(tracker(400_000, 123_456, "2027-02-28"), TODAY)).toMatchObject({
      percent: 30,
      remainingCents: 276_544,
    });
  });

  it("never reports 100% until the target is actually reached", () => {
    expect(trackerProgress(tracker(400_000, 399_999, "2027-02-28"), TODAY).percent).toBe(99);
  });

  it("reports exactly 100% and $0 remaining at the target", () => {
    expect(trackerProgress(tracker(400_000, 400_000, "2027-02-28"), TODAY)).toMatchObject({
      percent: 100,
      remainingCents: 0,
    });
  });

  it("caps progress at 100% and remaining spend at $0 when spending exceeds the target", () => {
    expect(trackerProgress(tracker(400_000, 950_000, "2027-02-28"), TODAY)).toMatchObject({
      percent: 100,
      remainingCents: 0,
    });
  });

  it("reports 0% with nothing spent", () => {
    expect(trackerProgress(tracker(300_000, 0, "2027-02-28"), TODAY)).toMatchObject({
      percent: 0,
      remainingCents: 300_000,
    });
  });
});

describe("trackerProgress: status and remaining days (AC2)", () => {
  it("is on track with more than DUE_SOON_DAYS left", () => {
    expect(trackerProgress(tracker(400_000, 0, "2027-01-31"), TODAY)).toMatchObject({
      status: "ON_TRACK",
      daysRemaining: 49,
    });
  });

  it(`is due soon with exactly ${DUE_SOON_DAYS} days left`, () => {
    expect(trackerProgress(tracker(400_000, 0, "2026-12-27"), TODAY)).toMatchObject({
      status: "DUE_SOON",
      daysRemaining: 14,
    });
  });

  it("is due soon on the deadline day itself, with 0 days left", () => {
    expect(trackerProgress(tracker(400_000, 0, TODAY), TODAY)).toMatchObject({
      status: "DUE_SOON",
      daysRemaining: 0,
    });
  });

  it("is overdue the day after the deadline, with days remaining never negative", () => {
    expect(trackerProgress(tracker(400_000, 0, "2026-12-12"), TODAY)).toMatchObject({
      status: "OVERDUE",
      daysRemaining: 0,
      daysOverdue: 1,
    });
  });

  it("is complete once the target is reached, even after the deadline", () => {
    expect(trackerProgress(tracker(400_000, 400_000, "2026-11-01"), TODAY)).toMatchObject({
      status: "COMPLETE",
      daysOverdue: 0,
    });
  });

  it("counts calendar days across a month and year boundary", () => {
    expect(trackerProgress(tracker(1, 0, "2027-03-01"), "2026-12-31").daysRemaining).toBe(60);
  });

  it("counts calendar days correctly across a US daylight-saving change", () => {
    expect(trackerProgress(tracker(1, 0, "2027-03-15"), "2027-03-13").daysRemaining).toBe(2);
  });
});

const VALID = {
  label: "Dining Plus bonus",
  targetSpend: "4000",
  spent: "250.50",
  deadline: "2027-03-01",
};

describe("parseTrackerInput: valid input", () => {
  it("returns cents and the ISO deadline", () => {
    expect(parseTrackerInput(VALID)).toEqual({
      ok: true,
      value: {
        label: "Dining Plus bonus",
        targetSpendCents: 400_000,
        spentCents: 25_050,
        deadline: "2027-03-01",
      },
    });
  });

  it("treats a blank amount spent as $0 and trims the label", () => {
    expect(parseTrackerInput({ ...VALID, label: "  My bonus ", spent: " " })).toMatchObject({
      ok: true,
      value: { label: "My bonus", spentCents: 0 },
    });
  });

  it("accepts a deadline in the past (the tracker is then overdue)", () => {
    expect(parseTrackerInput({ ...VALID, deadline: "2026-01-15" }).ok).toBe(true);
  });
});

describe("parseTrackerInput: rejects invalid input (AC3, A03)", () => {
  it.each(["", "   ", "x".repeat(61)])("rejects a blank or over-long label (%j)", (label) => {
    expect(parseTrackerInput({ ...VALID, label })).toEqual({ ok: false, error: "INVALID_LABEL" });
  });

  it.each(["0", "0.00", "-100", "abc", "1e3", "12.345", "", "1000000.01"])(
    "rejects a zero, negative, malformed or too-large target (%j)",
    (targetSpend) => {
      expect(parseTrackerInput({ ...VALID, targetSpend })).toEqual({
        ok: false,
        error: "INVALID_TARGET",
      });
    },
  );

  it.each(["-1", "abc", "0x10", "5.001", "1000000.01"])(
    "rejects a negative, malformed or too-large amount spent (%j)",
    (spent) => {
      expect(parseTrackerInput({ ...VALID, spent })).toEqual({ ok: false, error: "INVALID_SPENT" });
    },
  );

  it.each(["", "2027-02-30", "2027-13-01", "27-03-01", "2027/03/01", "2027-03-01T00:00", "soon"])(
    "rejects a missing, impossible or malformed deadline (%j)",
    (deadline) => {
      expect(parseTrackerInput({ ...VALID, deadline })).toEqual({
        ok: false,
        error: "INVALID_DATE",
      });
    },
  );

  it("rejects non-string values (e.g. repeated form fields)", () => {
    expect(parseTrackerInput({ ...VALID, targetSpend: ["1", "2"] })).toEqual({
      ok: false,
      error: "INVALID_TARGET",
    });
    expect(parseTrackerInput({ ...VALID, label: undefined })).toEqual({
      ok: false,
      error: "INVALID_LABEL",
    });
  });
});

/**
 * Security-review hardening ported from #70. Invisible characters are written only as \u
 * escapes, and test titles name them instead of printing them.
 */
describe("parseTrackerInput: label hardening (security review, #70)", () => {
  // A04: a free-text label must not become a place to store a card number.
  it.each([
    "Visa 4111111111111111",
    "4111 1111 1111 1111",
    "4111-1111-1111-1111",
    "Amex 378282246310005",
    "1234567890123",
  ])("rejects a label containing a 13-19 digit run (%j)", (label) => {
    expect(parseTrackerInput({ ...VALID, label })).toEqual({ ok: false, error: "INVALID_LABEL" });
  });

  it.each(["Spend 4000 by 2027-03-13", "Bonus 2026 #2", "123456789012"])(
    "still accepts ordinary numbers in a label (%j)",
    (label) => {
      expect(parseTrackerInput({ ...VALID, label }).ok).toBe(true);
    },
  );

  // Bidi overrides and isolates can make a label render misleadingly.
  it.each([
    { name: "U+202E right-to-left override", label: "evil\u202Etxt" },
    { name: "U+202A left-to-right embedding", label: "a\u202Ab" },
    { name: "U+2066 and U+2069 isolates", label: "a\u2066b\u2069" },
  ])("rejects a label with a bidi control ($name)", ({ label }) => {
    expect(parseTrackerInput({ ...VALID, label })).toEqual({ ok: false, error: "INVALID_LABEL" });
  });

  it.each([
    { name: "U+0000 NUL", label: "a\u0000b" },
    { name: "U+000A line feed", label: "line\u000Abreak" },
    { name: "U+0009 tab", label: "tab\u0009here" },
    { name: "U+007F delete", label: "del\u007Fete" },
  ])("rejects a label with an interior control character ($name)", ({ label }) => {
    expect(parseTrackerInput({ ...VALID, label })).toEqual({ ok: false, error: "INVALID_LABEL" });
  });

  it("accepts an emoji sequence joined with U+200D zero-width joiners", () => {
    const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
    expect(parseTrackerInput({ ...VALID, label: `Family ${family}` }).ok).toBe(true);
  });
});
