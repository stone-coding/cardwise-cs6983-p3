import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BonusTracker, type BonusTrackerProps } from "@/app/bonus/bonus-tracker";
import type { TrackerView } from "@/lib/bonus/types";

// /bonus is not in the proxy's PROTECTED_PREFIXES (auth is frozen, #47), so requireUser() on the
// page is the only access check for reads (DoD §3 A01).
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  listTrackers: vi.fn(),
  getCatalogCards: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  }),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/bonus/repository", () => ({ listTrackers: mocks.listTrackers }));
vi.mock("@/lib/catalog/repository", () => ({ getCatalogCards: mocks.getCatalogCards }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/app/bonus/actions", () => ({
  createTrackerAction: vi.fn(),
  updateSpentAction: vi.fn(),
  deleteTrackerAction: vi.fn(),
}));

const { default: BonusPage } = await import("@/app/bonus/page");

const tracker = (overrides: Partial<TrackerView>): TrackerView => ({
  id: "t1",
  label: "Travel Elite SUB",
  cardProductId: "cw-travel-elite",
  cardName: "Travel Elite",
  targetSpendCents: 400_000,
  spentCents: 0,
  deadline: "2027-03-13",
  ...overrides,
});

const CATALOG = [
  { id: "cw-dining-plus", name: "Dining Plus", annualFeeCents: 0, rates: {} },
  { id: "cw-travel-elite", name: "Travel Elite", annualFeeCents: 39_500, rates: {} },
];

/** Finds the BonusTracker element the page renders and returns its props. */
function trackerProps(node: ReactNode): BonusTrackerProps {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<{ children?: ReactNode }>;
      if (element.type === BonusTracker) return element.props as unknown as BonusTrackerProps;
      queue.push(element.props.children);
    }
  }
  throw new Error("BonusTracker not rendered");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T23:30:00Z"));
  mocks.getCatalogCards.mockResolvedValue(CATALOG);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("/bonus page: access control (A01)", () => {
  it("lets requireUser redirect an anonymous user before any tracker is loaded", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(BonusPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.requireUser).toHaveBeenCalledWith("/bonus");
    expect(mocks.listTrackers).not.toHaveBeenCalled();
    expect(mocks.getCatalogCards).not.toHaveBeenCalled();
  });

  it("loads only the signed-in user's trackers, after requireUser succeeds", async () => {
    mocks.requireUser.mockResolvedValue({ id: "user-1", role: "USER" });
    mocks.listTrackers.mockResolvedValue({ ok: true, trackers: [] });
    await BonusPage();
    expect(mocks.listTrackers).toHaveBeenCalledWith({ fake: "db" }, "user-1");
    expect(mocks.requireUser.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.listTrackers.mock.invocationCallOrder[0],
    );
  });

  it("redirects to sign-in when the session user no longer exists (INVALID_USER)", async () => {
    mocks.requireUser.mockResolvedValue({ id: "gone", role: "USER" });
    mocks.listTrackers.mockResolvedValue({ ok: false, error: "INVALID_USER" });
    await expect(BonusPage()).rejects.toThrow("NEXT_REDIRECT /signin?callbackUrl=%2Fbonus");
  });
});

describe("/bonus page: data passed to the island", () => {
  beforeEach(() => {
    mocks.requireUser.mockResolvedValue({ id: "user-1", role: "USER" });
  });

  it("shows the empty state data when the user has no trackers", async () => {
    mocks.listTrackers.mockResolvedValue({ ok: true, trackers: [] });
    expect(trackerProps(await BonusPage()).trackers).toEqual([]);
  });

  it("attaches bonusProgress for the server's UTC today to every tracker", async () => {
    mocks.listTrackers.mockResolvedValue({
      ok: true,
      trackers: [
        tracker({ id: "late", deadline: "2026-12-12", spentCents: 100_000 }),
        tracker({ id: "soon", deadline: "2026-12-27", spentCents: 0 }),
        tracker({ id: "done", deadline: "2027-01-31", spentCents: 500_000 }),
      ],
    });
    const props = trackerProps(await BonusPage());
    expect(props.trackers.map((t) => [t.id, t.progress])).toEqual([
      [
        "late",
        {
          percent: 25,
          remainingCents: 300_000,
          daysRemaining: 0,
          daysOverdue: 1,
          status: "overdue",
        },
      ],
      [
        "soon",
        {
          percent: 0,
          remainingCents: 400_000,
          daysRemaining: 14,
          daysOverdue: 0,
          status: "due_soon",
        },
      ],
      [
        "done",
        { percent: 100, remainingCents: 0, daysRemaining: 49, daysOverdue: 0, status: "complete" },
      ],
    ]);
  });

  it("passes the UTC date window and limit, and only id and name for card options", async () => {
    mocks.listTrackers.mockResolvedValue({ ok: true, trackers: [] });
    const props = trackerProps(await BonusPage());
    expect([props.today, props.maxDeadline, props.maxTrackers]).toEqual([
      "2026-12-13",
      "2028-12-13",
      20,
    ]);
    expect(props.cardOptions).toEqual([
      { id: "cw-dining-plus", name: "Dining Plus" },
      { id: "cw-travel-elite", name: "Travel Elite" },
    ]);
  });
});
