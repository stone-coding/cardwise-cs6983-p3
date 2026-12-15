import { beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { textOf } from "@/test/find-element";

// Dashboard: public page linking the modules; the sign-in prompt shows only to anonymous users.
const mocks = vi.hoisted(() => ({ getOptionalUser: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ getOptionalUser: mocks.getOptionalUser }));

const { default: Home } = await import("@/app/page");

/** Every link href in document order (depth-first), so tests can assert link order. */
function hrefs(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(hrefs);
  if (!isValidElement(node)) return [];
  const { href, children } = node.props as { href?: unknown; children?: ReactNode };
  return [...(typeof href === "string" ? [href] : []), ...hrefs(children)];
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("dashboard", () => {
  it("links the modules and invites anonymous users to sign in", async () => {
    mocks.getOptionalUser.mockResolvedValue(null);
    const tree = await Home();
    expect(hrefs(tree)).toEqual(expect.arrayContaining(["/optimizer", "/wallet", "/signin"]));
    expect(textOf(tree)).toContain("estimates");
  });

  it("lists the five modules in scope order, then the wallet", async () => {
    mocks.getOptionalUser.mockResolvedValue({ id: "u1", role: "USER" });
    expect(hrefs(await Home())).toEqual([
      "/optimizer",
      "/compare",
      "/cpp",
      "/tracker",
      "/annual-fee",
      "/wallet",
    ]);
  });

  it("tells anonymous users that the tools need sign-in", async () => {
    mocks.getOptionalUser.mockResolvedValue(null);
    expect(textOf(await Home())).toContain("to use the tools");
  });

  it("hides the sign-in prompt for a signed-in user", async () => {
    mocks.getOptionalUser.mockResolvedValue({ id: "u1", role: "USER" });
    expect(hrefs(await Home())).not.toContain("/signin");
  });
});
