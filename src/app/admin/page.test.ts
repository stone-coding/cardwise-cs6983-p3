import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminCatalog, type AdminCatalogProps } from "@/app/admin/admin-catalog";

// /admin: requireAdmin() runs on the server before any catalog read (DoD §3 A01).
// Anonymous users are redirected to sign in; signed-in non-admins get 403 (forbidden()).
const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listAllCards: vi.fn(),
  forbidden: vi.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;403");
  }),
}));

vi.mock("@/lib/auth/guards", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ fake: "db" }) }));
vi.mock("@/lib/catalog/admin-repository", () => ({ listAllCards: mocks.listAllCards }));
vi.mock("next/navigation", () => ({ forbidden: mocks.forbidden }));
vi.mock("@/app/admin/actions", () => ({
  createCardAction: vi.fn(),
  updateCardAction: vi.fn(),
  archiveCardAction: vi.fn(),
  restoreCardAction: vi.fn(),
}));

const { default: AdminPage } = await import("@/app/admin/page");

function catalogProps(node: ReactNode): AdminCatalogProps {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<{ children?: ReactNode }>;
      if (element.type === AdminCatalog) return element.props as unknown as AdminCatalogProps;
      queue.push(element.props.children);
    }
  }
  throw new Error("AdminCatalog not rendered");
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/admin page", () => {
  it.each(["NEXT_REDIRECT", "NEXT_HTTP_ERROR_FALLBACK;403"])(
    "stops before reading the catalog when requireAdmin throws %s",
    async (digest) => {
      const interrupt = new Error(digest);
      mocks.requireAdmin.mockRejectedValue(interrupt);
      await expect(AdminPage()).rejects.toBe(interrupt);
      expect(mocks.requireAdmin).toHaveBeenCalledWith("/admin");
      expect(mocks.listAllCards).not.toHaveBeenCalled();
    },
  );

  it("lists every card, including archived ones, for the session admin", async () => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", role: "ADMIN" });
    const cards = [{ id: "cw-a", name: "A", archived: true }];
    mocks.listAllCards.mockResolvedValue({ ok: true, cards });

    expect(catalogProps(await AdminPage())).toEqual({ cards });
    expect(mocks.listAllCards).toHaveBeenCalledWith({ fake: "db" }, "admin-1");
  });

  it("returns 403 if the database no longer grants the admin role", async () => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", role: "ADMIN" });
    mocks.listAllCards.mockResolvedValue({ ok: false, error: "FORBIDDEN" });
    await expect(AdminPage()).rejects.toThrow("403");
    expect(mocks.forbidden).toHaveBeenCalled();
  });
});
