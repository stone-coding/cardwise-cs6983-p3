import { beforeEach, describe, expect, it, vi } from "vitest";

// Guards are the server-side gate (DoD §3 A01). These tests mock the session source and
// Next's navigation interrupts so the wrappers' decisions are checked without a browser.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  authorize: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
  forbidden: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ getDb: () => ({}) }));
// `connection()` opts the guard out of prerendering (b211161); outside a request it would throw.
vi.mock("next/server", () => ({ connection: vi.fn(async () => undefined) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, forbidden: mocks.forbidden }));
vi.mock("./authorize", () => ({ authorize: mocks.authorize }));

const { authorizeRequest, requireUser, requireAdmin, getOptionalUser } =
  await import("@/lib/auth/guards");

const user = { id: "u1", role: "USER" as const };
const admin = { id: "a1", role: "ADMIN" as const };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("authorizeRequest", () => {
  it("passes a null user id to authorize when there is no session", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.authorize.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(authorizeRequest("USER")).resolves.toEqual({
      ok: false,
      error: "UNAUTHENTICATED",
    });
    expect(mocks.authorize).toHaveBeenCalledWith(expect.anything(), null, "USER");
  });

  it("passes the session user id and required role through", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.authorize.mockResolvedValue({ ok: true, user });
    await authorizeRequest("ADMIN");
    expect(mocks.authorize).toHaveBeenCalledWith(expect.anything(), "u1", "ADMIN");
  });
});

describe("requireUser", () => {
  it("redirects an anonymous user to sign-in with the callback", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.authorize.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(requireUser("/wallet")).rejects.toThrow("REDIRECT:/signin?callbackUrl=%2Fwallet");
  });

  it("returns the user when signed in", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.authorize.mockResolvedValue({ ok: true, user });
    await expect(requireUser("/wallet")).resolves.toEqual(user);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("requireAdmin", () => {
  it("redirects an anonymous user to sign-in", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.authorize.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/signin?callbackUrl=%2Fadmin");
    expect(mocks.forbidden).not.toHaveBeenCalled();
  });

  it("returns 403 (forbidden) for a signed-in non-admin", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.authorize.mockResolvedValue({ ok: false, error: "FORBIDDEN" });
    await expect(requireAdmin()).rejects.toThrow("FORBIDDEN");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns the admin", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "a1" } });
    mocks.authorize.mockResolvedValue({ ok: true, user: admin });
    await expect(requireAdmin()).resolves.toEqual(admin);
  });
});

describe("getOptionalUser", () => {
  it("returns null instead of redirecting when anonymous", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.authorize.mockResolvedValue({ ok: false, error: "UNAUTHENTICATED" });
    await expect(getOptionalUser()).resolves.toBeNull();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
