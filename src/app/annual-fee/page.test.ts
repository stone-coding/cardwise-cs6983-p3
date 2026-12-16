import { isValidElement, type ReactElement, type ReactNode } from "react";
import { findElement, textOf } from "@/test/find-element";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnnualFeeAnalyzer,
  FORM_FIELDS,
  type AnnualFeeAnalyzerProps,
} from "@/app/annual-fee/annual-fee-analyzer";
import type { CatalogCard } from "@/lib/catalog/types";

// /annual-fee is not in the proxy matcher (auth is frozen, #47), so requireUser() on the page is
// the only access check (DoD §3 A01). It must run before the query is read or the DB is queried.
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getCatalogCards: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/catalog/repository", () => ({ getCatalogCards: mocks.getCatalogCards }));

const { default: AnnualFeePage } = await import("@/app/annual-fee/page");

const DINING_PLUS: CatalogCard = {
  id: "cw-dining-plus",
  name: "Dining Plus",
  rates: { dining: 4, other: 1 },
  issuer: "Illustrative (fictional)",
  annualFeeCents: 9500,
  welcomeBonus: null,
  benefits: [],
  asOfDate: "2026-12-06",
};

const params = (query: Record<string, string | string[] | undefined>) => ({
  searchParams: Promise.resolve(query),
});

/** Finds the AnnualFeeAnalyzer element the page renders and returns its props. */
function analyzerProps(node: ReactNode): AnnualFeeAnalyzerProps {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<{ children?: ReactNode }>;
      if (element.type === AnnualFeeAnalyzer) {
        return element.props as unknown as AnnualFeeAnalyzerProps;
      }
      queue.push(element.props.children);
    }
  }
  throw new Error("AnnualFeeAnalyzer not rendered");
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCatalogCards.mockResolvedValue([DINING_PLUS]);
});

describe("/annual-fee authorization", () => {
  it("redirects anonymous users before reading the query or the catalog", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    mocks.requireUser.mockRejectedValue(redirect);
    const query = vi.fn();
    const searchParams = { then: query } as unknown as Promise<Record<string, string>>;

    await expect(AnnualFeePage({ searchParams })).rejects.toBe(redirect);
    expect(mocks.requireUser).toHaveBeenCalledWith("/annual-fee");
    expect(query).not.toHaveBeenCalled();
    expect(mocks.getCatalogCards).not.toHaveBeenCalled();
  });
});

describe("/annual-fee results", () => {
  beforeEach(() => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });
  });

  it("shows the empty form (no result, no error) before the form is submitted", async () => {
    const props = analyzerProps(await AnnualFeePage(params({})));
    expect(props.result).toBeNull();
    expect(props.cards).toEqual([
      { id: "cw-dining-plus", name: "Dining Plus", annualFeeCents: 9500 },
    ]);
  });

  it("analyzes a submitted query against the DB catalog", async () => {
    const props = analyzerProps(
      await AnnualFeePage(params({ card: "cw-dining-plus", spendDining: "4000", benefit1: "50" })),
    );
    expect(props.result).toMatchObject({ ok: true, cardName: "Dining Plus", netValueCents: 11500 });
    expect(props.values).toMatchObject({
      card: "cw-dining-plus",
      spendDining: "4000",
      benefit1: "50",
    });
  });

  it("returns the parser's error for malformed input", async () => {
    const props = analyzerProps(
      await AnnualFeePage(params({ card: "cw-dining-plus", spendDining: "-5" })),
    );
    expect(props.result).toEqual({ ok: false, error: "INVALID_SPEND" });
  });

  it("rejects a card that is not in the catalog", async () => {
    const props = analyzerProps(await AnnualFeePage(params({ card: "cw-nope" })));
    expect(props.result).toEqual({ ok: false, error: "UNKNOWN_CARD" });
  });

  it("echoes back only plain strings (a repeated parameter becomes blank)", async () => {
    const props = analyzerProps(
      await AnnualFeePage(params({ card: "cw-dining-plus", spendOther: ["1", "2"] })),
    );
    expect(props.values.spendOther).toBe("");
    expect(props.result).toEqual({ ok: false, error: "INVALID_SPEND" });
  });
});

describe("AnnualFeeAnalyzer states", () => {
  const EMPTY_VALUES = Object.fromEntries(
    FORM_FIELDS.map((field) => [field, ""]),
  ) as AnnualFeeAnalyzerProps["values"];
  const CARDS = [{ id: DINING_PLUS.id, name: DINING_PLUS.name, annualFeeCents: 9500 }];

  it("explains what to do before the form is submitted", () => {
    const tree = AnnualFeeAnalyzer({ cards: CARDS, values: EMPTY_VALUES, result: null });
    expect(textOf(tree)).toContain("Choose a card and enter your yearly spend");
  });

  it("shows an empty-catalog message instead of the form when there are no cards", () => {
    const tree = AnnualFeeAnalyzer({ cards: [], values: EMPTY_VALUES, result: null });
    expect(textOf(tree)).toContain("The card catalog is empty");
    expect(findElement(tree, (e) => e.type === "form")).toBeNull();
  });

  it("lets the server report a missing card instead of the browser's validation bubble", () => {
    const tree = AnnualFeeAnalyzer({ cards: CARDS, values: EMPTY_VALUES, result: null });
    expect(findElement(tree, (e) => e.type === "form")?.props.noValidate).toBe(true);
  });
});
