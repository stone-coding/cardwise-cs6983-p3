import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CardComparison, type CardComparisonProps } from "@/app/compare/card-comparison";
import type { CatalogCard } from "@/lib/catalog/types";

// /compare is not in the proxy's PROTECTED_PREFIXES (auth is frozen, #47), so requireUser() on the
// page is the only access check (DoD §3 A01). Security-reviewer finding #1 on #5.
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getCatalogCards: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/catalog/repository", () => ({ getCatalogCards: mocks.getCatalogCards }));

const { default: ComparePage } = await import("@/app/compare/page");

const card = (id: string, name: string): CatalogCard => ({
  id,
  name,
  rates: { other: 1 },
  issuer: "Illustrative (fictional)",
  annualFeeCents: 0,
  welcomeBonus: null,
  benefits: [],
  asOfDate: "2026-12-06",
});
const CATALOG = [card("cw-a", "Card A"), card("cw-b", "Card B")];

const params = (cards?: string | string[]) => ({ searchParams: Promise.resolve({ cards }) });

/** Finds the CardComparison element the page renders and returns its props. */
function comparisonProps(node: ReactNode): CardComparisonProps {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<{ children?: ReactNode }>;
      if (element.type === CardComparison) return element.props as unknown as CardComparisonProps;
      queue.push(element.props.children);
    }
  }
  throw new Error("CardComparison not rendered");
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/compare page — access control (A01)", () => {
  it("lets requireUser redirect an anonymous user before the catalog is loaded", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(ComparePage(params(["cw-a", "cw-b"]))).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.requireUser).toHaveBeenCalledWith("/compare");
    expect(mocks.getCatalogCards).not.toHaveBeenCalled();
  });

  it("loads the catalog only after requireUser succeeds", async () => {
    mocks.requireUser.mockResolvedValue({ id: "user-1", role: "USER" });
    mocks.getCatalogCards.mockResolvedValue(CATALOG);

    await ComparePage(params());
    expect(mocks.requireUser).toHaveBeenCalledWith("/compare");
    expect(mocks.getCatalogCards).toHaveBeenCalledTimes(1);
    expect(mocks.requireUser.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.getCatalogCards.mock.invocationCallOrder[0],
    );
  });
});

describe("/compare page — server-side validation (A03)", () => {
  beforeEach(() => {
    mocks.requireUser.mockResolvedValue({ id: "user-1", role: "USER" });
    mocks.getCatalogCards.mockResolvedValue(CATALOG);
  });

  it("shows no result before the form is submitted", async () => {
    expect(comparisonProps(await ComparePage(params())).result).toBeNull();
  });

  it.each([
    ["an unknown id", ["cw-a", "not-a-card"], "UNKNOWN_CARD"],
    ["a duplicate", ["cw-a", "cw-a"], "DUPLICATE_CARD"],
    ["a single card", "cw-a", "TOO_FEW_CARDS"],
  ])("rejects %s from the query string on the server", async (_label, cards, error) => {
    expect(comparisonProps(await ComparePage(params(cards))).result).toEqual({ ok: false, error });
  });

  it("compares valid catalog ids and passes only id and name as select options", async () => {
    const props = comparisonProps(await ComparePage(params(["cw-b", "cw-a"])));
    expect(props.result?.ok && props.result.cards.map((c) => c.id)).toEqual(["cw-b", "cw-a"]);
    expect(props.options).toEqual([
      { id: "cw-a", name: "Card A" },
      { id: "cw-b", name: "Card B" },
    ]);
  });
});
