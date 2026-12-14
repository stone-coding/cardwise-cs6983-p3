import { describe, expect, it } from "vitest";
import { parseSpentInput, parseTrackerInput } from "@/lib/bonus/parse-tracker-input";

const TODAY = "2026-12-13";
const valid = {
  label: "Travel Elite SUB",
  targetSpend: "4000",
  spent: "250.75",
  deadline: "2027-03-13",
  cardId: "cw-travel-elite",
};

describe("parseTrackerInput: valid input", () => {
  it("converts dollars to exact integer cents and keeps the trimmed fields", () => {
    expect(parseTrackerInput({ ...valid, label: "  Travel Elite SUB  " }, TODAY)).toEqual({
      ok: true,
      input: {
        label: "Travel Elite SUB",
        targetSpendCents: 400_000,
        spentCents: 25_075,
        deadline: "2027-03-13",
        cardId: "cw-travel-elite",
      },
    });
  });

  it("parses 3000.50 as 300050 cents", () => {
    const result = parseTrackerInput({ ...valid, targetSpend: "3000.50" }, TODAY);
    expect(result.ok && result.input.targetSpendCents).toBe(300_050);
  });

  it.each([undefined, "", "   "])("treats spent %j as $0 on create", (spent) => {
    const result = parseTrackerInput({ ...valid, spent }, TODAY);
    expect(result.ok && result.input.spentCents).toBe(0);
  });

  it("accepts spent above the target (progress is capped later, not rejected)", () => {
    const result = parseTrackerInput({ ...valid, targetSpend: "100", spent: "250" }, TODAY);
    expect(result.ok && result.input.spentCents).toBe(25_000);
  });

  it("accepts the maximum target of $1,000,000", () => {
    const result = parseTrackerInput({ ...valid, targetSpend: "1000000" }, TODAY);
    expect(result.ok && result.input.targetSpendCents).toBe(100_000_000);
  });

  it.each([undefined, "", "  "])("treats cardId %j as no card (null)", (cardId) => {
    const result = parseTrackerInput({ ...valid, cardId }, TODAY);
    expect(result.ok && result.input.cardId).toBeNull();
  });

  it("accepts a 60-character label and counts emoji as single characters", () => {
    const sixty = "a".repeat(60);
    expect(parseTrackerInput({ ...valid, label: sixty }, TODAY).ok).toBe(true);
    const emoji = "💳".repeat(60); // 60 code points, 120 UTF-16 units
    expect(parseTrackerInput({ ...valid, label: emoji }, TODAY).ok).toBe(true);
  });

  it("ignores extra fields such as a client-supplied userId", () => {
    const result = parseTrackerInput({ ...valid, userId: "someone-else" }, TODAY);
    expect(result.ok && Object.keys(result.input).sort()).toEqual([
      "cardId",
      "deadline",
      "label",
      "spentCents",
      "targetSpendCents",
    ]);
  });
});

describe("parseTrackerInput: rejects invalid fields", () => {
  it.each([
    undefined,
    "",
    "   ",
    "a".repeat(61),
    "💳".repeat(61),
    "line\nbreak",
    "tab\there",
    42,
    ["x"],
  ])("rejects label %j with INVALID_LABEL", (label) => {
    expect(parseTrackerInput({ ...valid, label }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_LABEL",
    });
  });

  it.each([
    undefined,
    "",
    "0",
    "0.00",
    "-5",
    "abc",
    "1e3",
    "0x10",
    "10.001",
    "1000000.01",
    "1,000",
    "Infinity",
    "NaN",
    4000,
    ["4000"],
  ])("rejects target %j with INVALID_TARGET", (targetSpend) => {
    expect(parseTrackerInput({ ...valid, targetSpend }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_TARGET",
    });
  });

  it.each(["-1", "x", "1e2", "1000000.01", "5.555", 10, ["10"]])(
    "rejects spent %j with INVALID_SPENT",
    (spent) => {
      expect(parseTrackerInput({ ...valid, spent }, TODAY)).toEqual({
        ok: false,
        error: "INVALID_SPENT",
      });
    },
  );

  it.each([undefined, "", "2027-02-30", "03/13/2027", "2027-3-13", 20270313, ["2027-03-13"]])(
    "rejects deadline %j with INVALID_DEADLINE",
    (deadline) => {
      expect(parseTrackerInput({ ...valid, deadline }, TODAY)).toEqual({
        ok: false,
        error: "INVALID_DEADLINE",
      });
    },
  );

  it.each([42, ["cw-travel-elite"], { id: "cw-travel-elite" }])(
    "rejects the non-string cardId %j with UNKNOWN_CARD",
    (cardId) => {
      expect(parseTrackerInput({ ...valid, cardId }, TODAY)).toEqual({
        ok: false,
        error: "UNKNOWN_CARD",
      });
    },
  );
});

describe("parseTrackerInput: security-review hardening (#20)", () => {
  // Finding 1 (A04): a free-text label must not become a place to store a card number.
  it.each([
    "Visa 4111111111111111",
    "4111 1111 1111 1111",
    "4111-1111-1111-1111",
    "Amex 378282246310005",
    "1234567890123",
  ])("rejects label %j containing a 13-19 digit run with INVALID_LABEL", (label) => {
    expect(parseTrackerInput({ ...valid, label }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_LABEL",
    });
  });

  it.each(["Spend 4000 by 2027-03-13", "Bonus 2026 #2", "Call 555 0100", "123456789012"])(
    "still accepts ordinary numbers in label %j",
    (label) => {
      expect(parseTrackerInput({ ...valid, label }, TODAY).ok).toBe(true);
    },
  );

  // Finding 6: bidi overrides can make a label render misleadingly; ZWJ emoji stay allowed.
  it.each(["evil\u202Etxt", "a\u2066b\u2069"])("rejects bidi controls in %j", (label) => {
    expect(parseTrackerInput({ ...valid, label }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_LABEL",
    });
  });

  it("accepts an emoji joined with a zero-width joiner", () => {
    expect(parseTrackerInput({ ...valid, label: "Family 👨\u200D👩\u200D👧" }, TODAY).ok).toBe(
      true,
    );
  });

  // Finding 2 (A03): card ids are bounded and kebab-case before any DB lookup.
  it.each(["x".repeat(65), "CW-TRAVEL-ELITE", "cw travel", "cw_travel", "<script>", "cw-é"])(
    "rejects malformed cardId %j with UNKNOWN_CARD",
    (cardId) => {
      expect(parseTrackerInput({ ...valid, cardId }, TODAY)).toEqual({
        ok: false,
        error: "UNKNOWN_CARD",
      });
    },
  );
});

describe("parseTrackerInput: deadline window (today .. today + 2 years)", () => {
  it("rejects yesterday with DEADLINE_IN_PAST", () => {
    expect(parseTrackerInput({ ...valid, deadline: "2026-12-12" }, TODAY)).toEqual({
      ok: false,
      error: "DEADLINE_IN_PAST",
    });
  });

  it.each([TODAY, "2028-12-13"])("accepts %s (inclusive bounds)", (deadline) => {
    const result = parseTrackerInput({ ...valid, deadline }, TODAY);
    expect(result.ok && result.input.deadline).toBe(deadline);
  });

  it("rejects one day past today + 2 years with DEADLINE_TOO_FAR", () => {
    expect(parseTrackerInput({ ...valid, deadline: "2028-12-14" }, TODAY)).toEqual({
      ok: false,
      error: "DEADLINE_TOO_FAR",
    });
  });

  it("clamps the limit for a Feb 29 today (limit becomes Feb 28)", () => {
    const leapToday = "2028-02-29";
    expect(parseTrackerInput({ ...valid, deadline: "2030-02-28" }, leapToday).ok).toBe(true);
    expect(parseTrackerInput({ ...valid, deadline: "2030-03-01" }, leapToday)).toEqual({
      ok: false,
      error: "DEADLINE_TOO_FAR",
    });
  });
});

describe("parseTrackerInput: fixed error order", () => {
  it("reports label, then target, then spent, then deadline, then card", () => {
    const allBad = { label: "", targetSpend: "0", spent: "-1", deadline: "x", cardId: 1 };
    expect(parseTrackerInput(allBad, TODAY)).toEqual({ ok: false, error: "INVALID_LABEL" });
    expect(parseTrackerInput({ ...allBad, label: "ok" }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_TARGET",
    });
    expect(parseTrackerInput({ ...allBad, label: "ok", targetSpend: "1" }, TODAY)).toEqual({
      ok: false,
      error: "INVALID_SPENT",
    });
    expect(
      parseTrackerInput({ ...allBad, label: "ok", targetSpend: "1", spent: "0" }, TODAY),
    ).toEqual({ ok: false, error: "INVALID_DEADLINE" });
    expect(
      parseTrackerInput(
        { ...allBad, label: "ok", targetSpend: "1", spent: "0", deadline: TODAY },
        TODAY,
      ),
    ).toEqual({ ok: false, error: "UNKNOWN_CARD" });
  });
});

describe("parseSpentInput (update spent as a new total)", () => {
  it.each([
    ["0", 0],
    ["1500", 150_000],
    [" 99.9 ", 9_990],
    ["1000000", 100_000_000],
  ])("parses %j to %i cents", (raw, cents) => {
    expect(parseSpentInput(raw)).toEqual({ ok: true, spentCents: cents });
  });

  it.each([undefined, "", "   ", "-1", "x", "1e2", "5.555", "1000000.01", 10, ["10"], null])(
    "rejects %j with INVALID_SPENT (an empty update is not a silent reset to $0)",
    (raw) => {
      expect(parseSpentInput(raw)).toEqual({ ok: false, error: "INVALID_SPENT" });
    },
  );
});
