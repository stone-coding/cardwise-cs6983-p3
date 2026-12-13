import { describe, expect, it } from "vitest";
import {
  SIGN_IN_PROVIDERS,
  buildOAuthProviders,
  isSignInProviderId,
  signInErrorMessage,
} from "@/lib/auth/providers";

describe("SIGN_IN_PROVIDERS (sign-in page order)", () => {
  it("offers exactly Google first, then GitHub", () => {
    expect(SIGN_IN_PROVIDERS.map((p) => p.id)).toEqual(["google", "github"]);
    expect(SIGN_IN_PROVIDERS.map((p) => p.label)).toEqual([
      "Continue with Google",
      "Continue with GitHub",
    ]);
  });
});

describe("isSignInProviderId (server-side allowlist, A03)", () => {
  it.each(["google", "github"])("accepts %s", (id) => {
    expect(isSignInProviderId(id)).toBe(true);
  });

  it.each(["credentials", "email", "Google", " github", "", undefined, null, 42])(
    "rejects %s",
    (id) => {
      expect(isSignInProviderId(id)).toBe(false);
    },
  );
});

describe("buildOAuthProviders (Auth.js provider config)", () => {
  const providers = buildOAuthProviders();
  const google = providers.find((p) => p.id === "google");

  it("configures exactly google and github, in that order", () => {
    expect(providers.map((p) => p.id)).toEqual(["google", "github"]);
  });

  it("requests only minimal OIDC scopes from Google", () => {
    expect(google?.options?.authorization).toEqual({
      params: { scope: "openid email profile" },
    });
  });

  it.each(["google", "github"])("never enables dangerous email account linking for %s", (id) => {
    const provider = providers.find((p) => p.id === id);
    expect(provider?.options?.allowDangerousEmailAccountLinking).not.toBe(true);
  });
});

describe("signInErrorMessage (friendly /signin errors)", () => {
  it("tells the user to use their original provider on an account conflict", () => {
    expect(signInErrorMessage("OAuthAccountNotLinked")).toMatch(/original/i);
  });

  it("explains an unverified Google email", () => {
    expect(signInErrorMessage("EmailNotVerified")).toMatch(/verif/i);
  });

  it.each(["AccessDenied", "Configuration", "OAuthCallbackError", "something-else"])(
    "shows a generic message for %s without echoing the code",
    (code) => {
      const message = signInErrorMessage(code);
      expect(message).toMatch(/try again/i);
      expect(message).not.toContain(code);
    },
  );

  it.each([undefined, ""])("shows nothing when there is no error (%s)", (code) => {
    expect(signInErrorMessage(code)).toBeNull();
  });
});

describe("signInErrorMessage hardening (security-reviewer finding #1 on #47)", () => {
  it.each(["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"])(
    "returns the generic string for prototype key %s",
    (code) => {
      expect(signInErrorMessage(code)).toBe("Sign-in did not complete. Please try again.");
    },
  );
});
