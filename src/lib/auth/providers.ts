import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

/** The only sign-in methods CardWise offers, in display order (Google first for general consumers). */
export const SIGN_IN_PROVIDERS = [
  { id: "google", label: "Continue with Google" },
  { id: "github", label: "Continue with GitHub" },
] as const;

export type SignInProviderId = (typeof SIGN_IN_PROVIDERS)[number]["id"];

/** Server-side allowlist for provider ids coming from a request (A03). */
export function isSignInProviderId(value: unknown): value is SignInProviderId {
  return SIGN_IN_PROVIDERS.some((p) => p.id === value);
}

/**
 * Auth.js providers. Client ids/secrets come from AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET and
 * AUTH_GITHUB_ID / AUTH_GITHUB_SECRET, read by Auth.js itself. Dangerous email linking stays
 * off (the default): an email match never merges accounts.
 */
export function buildOAuthProviders() {
  return [Google({ authorization: { params: { scope: "openid email profile" } } }), GitHub({})];
}

const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already registered with a different sign-in method. Please continue with the provider you originally used.",
  EmailNotVerified:
    "Your Google account's email address is not verified. Verify it with Google, then sign in again.",
};

const GENERIC_ERROR = "Sign-in did not complete. Please try again.";

/** Maps an Auth.js / CardWise error code from `/signin?error=` to a user-facing message. */
export function signInErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  // Own-property lookup only: `?error=__proto__` or `constructor` must not reach React.
  return Object.hasOwn(ERROR_MESSAGES, code) ? ERROR_MESSAGES[code] : GENERIC_ERROR;
}
