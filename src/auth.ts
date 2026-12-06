import NextAuth from "next-auth";
import { decideSignIn } from "@/lib/auth/account-policy";
import { createAuthAdapter } from "@/lib/auth/adapter";
import { buildOAuthProviders } from "@/lib/auth/providers";
import { getDb } from "@/lib/db";

/**
 * Auth.js v5 with Google and GitHub. Secrets come only from the environment (AUTH_SECRET,
 * AUTH_GOOGLE_ID/SECRET, AUTH_GITHUB_ID/SECRET), read by Auth.js itself. Database sessions
 * via the role-safe Prisma adapter. Lazy config so the DB client is created on first request.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: createAuthAdapter(getDb()),
  providers: buildOAuthProviders(),
  session: { strategy: "database" },
  // Errors (including account conflicts) land on the sign-in page with a friendly message.
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    signIn: (params) => decideSignIn(getDb(), params),
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
}));
