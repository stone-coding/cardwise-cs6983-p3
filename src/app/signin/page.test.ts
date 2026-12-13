import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElement, textOf } from "@/test/find-element";

// /signin must never forward users to an attacker-chosen site (open redirect) and must not echo
// raw error codes from the query string.
const mocks = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock("@/auth", () => ({ signIn: mocks.signIn }));

const { default: SignInPage } = await import("@/app/signin/page");

const render = (params: { callbackUrl?: string; error?: string }) =>
  SignInPage({ searchParams: Promise.resolve(params) });

async function submitProvider(tree: Awaited<ReturnType<typeof render>>, index: number) {
  const forms: Array<() => Promise<void>> = [];
  findElement(tree, (e) => {
    if (e.type === "form") forms.push(e.props.action as () => Promise<void>);
    return false;
  });
  await forms[index]();
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/signin page", () => {
  it("offers one form per provider and signs in with the safe callback URL", async () => {
    const tree = await render({ callbackUrl: "/wallet" });
    await submitProvider(tree, 0);
    await submitProvider(tree, 1);
    expect(mocks.signIn.mock.calls).toEqual([
      ["google", { redirectTo: "/wallet" }],
      ["github", { redirectTo: "/wallet" }],
    ]);
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example"])(
    "replaces an external callback URL (%s) with the home page",
    async (callbackUrl) => {
      await submitProvider(await render({ callbackUrl }), 0);
      expect(mocks.signIn).toHaveBeenCalledWith("google", { redirectTo: "/" });
    },
  );

  it("shows the generic alert for an unknown error code and never echoes it", async () => {
    const tree = await render({ error: "<script>alert(1)</script>" });
    const alert = findElement(tree, (e) => e.props.role === "alert");
    expect(alert).not.toBeNull();
    expect(textOf(tree)).not.toContain("<script>");
  });

  it("shows no alert without an error", async () => {
    const tree = await render({});
    expect(findElement(tree, (e) => e.props.role === "alert")).toBeNull();
  });
});
