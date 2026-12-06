import type { Db } from "@/lib/db";
import { isSignInProviderId } from "./providers";

export type OAuthSignInAttempt = {
  provider: string;
  providerAccountId: string;
  email: string | null | undefined;
  /** Google's OIDC `email_verified` claim; GitHub only returns verified emails. */
  emailVerified?: boolean;
};

/** Maps the Auth.js `signIn` callback arguments to the attempt checked below. */
export function toSignInAttempt(
  user: { email?: string | null },
  account: { provider: string; providerAccountId: string },
  profile?: { email_verified?: unknown } | null,
): OAuthSignInAttempt {
  return {
    provider: account.provider,
    providerAccountId: account.providerAccountId,
    email: user.email,
    emailVerified:
      typeof profile?.email_verified === "boolean" ? profile.email_verified : undefined,
  };
}

export type OAuthSignInError = "OAuthAccountNotLinked" | "EmailNotVerified" | "AccessDenied";
export type OAuthSignInDecision = { ok: true } | { ok: false; error: OAuthSignInError };

/**
 * Runs in the Auth.js `signIn` callback, before any user or account row is written.
 * - Returning account (same provider + provider account id): allowed.
 * - New account whose email already belongs to any user: rejected. Accounts are never
 *   merged by email (no `allowDangerousEmailAccountLinking`), so no duplicate user appears.
 * - New Google account without a verified email: rejected.
 */
export async function checkOAuthSignIn(
  db: Db,
  attempt: OAuthSignInAttempt,
): Promise<OAuthSignInDecision> {
  if (!isSignInProviderId(attempt.provider)) return { ok: false, error: "AccessDenied" };

  const existingAccount = await db.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: attempt.provider,
        providerAccountId: attempt.providerAccountId,
      },
    },
    select: { userId: true },
  });
  if (existingAccount) return { ok: true };

  if (attempt.provider === "google" && attempt.emailVerified !== true) {
    return { ok: false, error: "EmailNotVerified" };
  }

  if (attempt.email) {
    const owner = await db.user.findFirst({
      where: { email: { equals: attempt.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (owner) return { ok: false, error: "OAuthAccountNotLinked" };
  }

  return { ok: true };
}
