import { describe, expect, it } from "vitest";
import { addYearsUtc, daysBetween, parseIsoDate, todayUtc } from "@/lib/bonus/dates";

describe("parseIsoDate", () => {
  it.each(["2026-12-13", "2027-01-01", "2028-02-29", "1999-12-31"])("accepts %s", (date) => {
    expect(parseIsoDate(date)).toBe(date);
  });

  it("trims surrounding whitespace", () => {
    expect(parseIsoDate("  2026-12-13 ")).toBe("2026-12-13");
  });

  it.each([
    "2026-02-30",
    "2027-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-04-31",
    "2026-1-5",
    "12/31/2026",
    "2026-12-13T00:00:00Z",
    "20261213",
    "",
    "   ",
    "not-a-date",
  ])("rejects %j", (value) => {
    expect(parseIsoDate(value)).toBeNull();
  });

  it.each([undefined, null, 20261213, ["2026-12-13"], { date: "2026-12-13" }])(
    "rejects the non-string %j",
    (value) => {
      expect(parseIsoDate(value)).toBeNull();
    },
  );
});

describe("daysBetween", () => {
  it.each([
    ["2026-12-13", "2026-12-13", 0],
    ["2026-12-13", "2026-12-14", 1],
    ["2026-12-13", "2026-12-12", -1],
    ["2026-12-31", "2027-01-01", 1],
    ["2026-01-31", "2026-03-01", 29],
    ["2028-02-28", "2028-03-01", 2],
    ["2026-12-13", "2028-12-13", 731],
    ["2026-12-13", "2026-11-13", -30],
  ])("from %s to %s is %i days", (from, to, days) => {
    expect(daysBetween(from, to)).toBe(days);
  });
});

describe("todayUtc", () => {
  it("returns the UTC calendar date late in the UTC day", () => {
    expect(todayUtc(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-13");
  });

  it("returns the UTC calendar date just after UTC midnight", () => {
    expect(todayUtc(new Date("2026-12-14T00:30:00Z"))).toBe("2026-12-14");
  });

  it("defaults to the current time", () => {
    expect(todayUtc()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("addYearsUtc", () => {
  it("adds whole years to an ordinary date", () => {
    expect(addYearsUtc("2026-12-13", 2)).toBe("2028-12-13");
  });

  it("clamps Feb 29 to Feb 28 when the target year has no leap day", () => {
    expect(addYearsUtc("2028-02-29", 2)).toBe("2030-02-28");
  });

  it("keeps Feb 29 when the target year is a leap year", () => {
    expect(addYearsUtc("2028-02-29", 4)).toBe("2032-02-29");
  });
});
