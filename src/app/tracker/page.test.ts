import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrackerManager, type TrackerManagerProps } from "@/app/tracker/tracker-manager";

// /tracker is not in the proxy matcher (auth is frozen, #47): requireUser() on the page is the
// only access check (DoD §3 A01). Trackers are loaded for the session user only.
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  listTrackers: vi.fn(),
  getCatalogCards: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/tracker/repository", () => ({ listTrackers: mocks.listTrackers }));
vi.mock("@/lib/catalog/repository", () => ({ getCatalogCards: mocks.getCatalogCards }));
vi.mock("@/app/tracker/actions", () => ({
  createTrackerAction: vi.fn(),
  updateSpentAction: vi.fn(),
  deleteTrackerAction: vi.fn(),
}));

const { default: TrackerPage } = await import("@/app/tracker/page");

function managerProps(node: ReactNode): TrackerManagerProps {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<{ children?: ReactNode }>;
      if (element.type === TrackerManager) return element.props as unknown as TrackerManagerProps;
      queue.push(element.props.children);
    }
  }
  throw new Error("TrackerManager not rendered");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T15:00:00Z"));
  mocks.getCatalogCards.mockResolvedValue([
    { id: "cw-dining-plus", name: "Dining Plus" },
    { id: "cw-flat-two", name: "Flat Two" },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("/tracker page", () => {
  it("redirects anonymous users before loading any tracker", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    mocks.requireUser.mockRejectedValue(redirect);
    await expect(TrackerPage()).rejects.toBe(redirect);
    expect(mocks.requireUser).toHaveBeenCalledWith("/tracker");
    expect(mocks.listTrackers).not.toHaveBeenCalled();
    expect(mocks.getCatalogCards).not.toHaveBeenCalled();
  });

  it("loads trackers for the session user only and adds progress for today", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });
    mocks.listTrackers.mockResolvedValue([
      {
        id: "t1",
        label: "Dining Plus bonus",
        cardProductId: "cw-dining-plus",
        targetSpendCents: 400_000,
        spentCents: 500_000,
        deadline: "2026-12-20",
      },
    ]);

    const props = managerProps(await TrackerPage());
    expect(mocks.listTrackers).toHaveBeenCalledWith({ fake: "db" }, "u1");
    expect(props.cards).toEqual([
      { id: "cw-dining-plus", name: "Dining Plus" },
      { id: "cw-flat-two", name: "Flat Two" },
    ]);
    expect(props.trackers).toEqual([
      expect.objectContaining({
        id: "t1",
        cardName: "Dining Plus",
        progress: {
          percent: 100,
          remainingCents: 0,
          daysRemaining: 7,
          daysOverdue: 0,
          status: "COMPLETE",
        },
      }),
    ]);
  });

  it("shows no card name for a tracker without a card", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });
    mocks.listTrackers.mockResolvedValue([
      {
        id: "t2",
        label: "Other",
        cardProductId: null,
        targetSpendCents: 100,
        spentCents: 0,
        deadline: "2027-01-01",
      },
    ]);
    expect(managerProps(await TrackerPage()).trackers[0].cardName).toBeNull();
  });
});
