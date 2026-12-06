import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import type { Db } from "@/lib/db";

/**
 * Prisma adapter with role-safe provisioning: a first-time OAuth user is created from an
 * explicit allowlist of profile fields, so the id is database-generated and the role always
 * takes the schema default (USER). Nothing in an OAuth profile can grant ADMIN (A01).
 */
export function createAuthAdapter(db: Db): Adapter {
  // The adapter is typed against the default @prisma/client export; our client is generated
  // by the Prisma 7 `prisma-client` generator with the same model delegates.
  const base = PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]);
  return {
    ...base,
    async createUser(user) {
      const created = await db.user.create({
        data: {
          name: user.name ?? null,
          // Lower-cased so the unique index also blocks case-variant duplicates.
          email: user.email ? user.email.toLowerCase() : user.email,
          emailVerified: user.emailVerified ?? null,
          image: user.image ?? null,
        },
      });
      return created as AdapterUser;
    },
  };
}
