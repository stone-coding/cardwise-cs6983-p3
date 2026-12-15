import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElement, textOf } from "@/test/find-element";

// Dashboard: public page linking the modules; the sign-in prompt shows only to anonymous users.
const mocks = vi.hoisted(() => ({ getOptionalUser: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ getOptionalUser: mocks.getOptionalUser }));

const { default: Home } = await import("@/app/page");

function hrefs(tree: Awaited<ReturnType<typeof Home>>): string[] {
  const found: string[] = [];
  findElement(tree, (e) => {
    if (typeof e.props.href === "string") found.push(e.props.href);
    return false;
  });
  return found;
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
