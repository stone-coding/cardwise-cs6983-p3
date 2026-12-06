import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { getDb } from "@/lib/db";

/**
 * Auth.js v5. Secrets come only from the environment (AUTH_SECRET, AUTH_GITHUB_ID,
 * AUTH_GITHUB_SECRET), read by Auth.js itself. Database sessions via the Prisma adapter.
 * Lazy config so the DB client is created on first request, not at build time.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  // The adapter is typed against the default @prisma/client export; our client is generated
  // by the Prisma 7 `prisma-client` generator with the same model delegates.
  adapter: PrismaAdapter(getDb() as unknown as Parameters<typeof PrismaAdapter>[0]),
  providers: [GitHub],
  session: { strategy: "database" },
  pages: { signIn: "/signin" },
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
}));
