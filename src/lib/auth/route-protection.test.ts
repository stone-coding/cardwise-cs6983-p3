import { describe, expect, it } from "vitest";
import {
  hasSessionCookie,
  protectedRouteDecision,
  safeCallbackUrl,
} from "@/lib/auth/route-protection";

describe("protectedRouteDecision (optimistic proxy check)", () => {
  it.each(["/wallet", "/wallet/edit", "/optimizer", "/admin", "/admin/cards"])(
    "redirects anonymous visitors of %s to sign-in with a same-site callback",
    (pathname) => {
      expect(protectedRouteDecision(pathname, false)).toEqual({
        action: "redirect",
        to: `/signin?callbackUrl=${encodeURIComponent(pathname)}`,
      });
    },
  );

  it("lets visitors with a session cookie through (the server still verifies the session)", () => {
    expect(protectedRouteDecision("/wallet", true)).toEqual({ action: "next" });
  });

  it.each(["/", "/signin", "/api/auth/callback/github", "/compare", "/wallet-tips", "/administer"])(
    "does not protect %s (segment-aware prefixes)",
    (pathname) => {
      expect(protectedRouteDecision(pathname, false)).toEqual({ action: "next" });
    },
  );
});

describe("hasSessionCookie", () => {
  it("recognises the Auth.js session cookie on http and https", () => {
    expect(hasSessionCookie(["authjs.session-token"])).toBe(true);
    expect(hasSessionCookie(["__Secure-authjs.session-token"])).toBe(true);
  });

  it("ignores unrelated or empty cookies", () => {
    expect(hasSessionCookie([])).toBe(false);
    expect(hasSessionCookie(["authjs.csrf-token", "theme"])).toBe(false);
  });
});

describe("safeCallbackUrl (no open redirects after sign-in)", () => {
  it.each(["/wallet", "/optimizer?category=dining", "/admin/cards"])(
    "keeps same-site path %s",
    (url) => {
      expect(safeCallbackUrl(url)).toBe(url);
    },
  );

  it.each([
    undefined,
    "",
    "wallet",
    "//evil.example",
    "/\\evil.example",
    "https://evil.example/wallet",
    "javascript:alert(1)",
    "/%2F%2Fevil.example",
  ])("falls back to / for %s", (url) => {
    expect(safeCallbackUrl(url)).toBe("/");
  });
});
