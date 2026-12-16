import { randomBytes, randomUUID } from "node:crypto";
import { test as base, type BrowserContext } from "@playwright/test";
import { Pool } from "pg";
import { E2E_BASE_URL, E2E_DATABASE_URL } from "./env";

type Role = "USER" | "ADMIN";

/**
 * Signs a browser context in as a fresh user by creating a real Auth.js database session
 * (User + Session rows in the local E2E test database) and presenting its cookie. The app's
 * normal session lookup and server-side role checks run unchanged; nothing in the app is
 * bypassed. Uses `pg` with parameterized queries because Playwright loads specs as CommonJS
 * and the Prisma 7 client is ESM-only.
 */
type Fixtures = {
  db: Pool;
  signIn: (context: BrowserContext, role?: Role) => Promise<{ userId: string }>;
};

export const test = base.extend<Fixtures>({
  db: async ({}, provide) => {
    const pool = new Pool({ connectionString: E2E_DATABASE_URL, max: 2 });
    await provide(pool);
    await pool.end();
  },
  signIn: async ({ db }, provide) => {
    const userIds: string[] = [];
    await provide(async (context, role = "USER") => {
      const userId = `e2e-${randomUUID()}`;
      // Prisma stores DateTime as `timestamp without time zone` holding UTC, so write UTC
      // explicitly: a bare now() uses the server's TimeZone, and on a non-UTC local Postgres the
      // session would already look expired to Auth.js.
      await db.query(
        `INSERT INTO "User" ("id", "email", "name", "role", "updatedAt")
         VALUES ($1, $2, $3, $4::"Role", timezone('UTC', now()))`,
        [userId, `${userId}@test.invalid`, `E2E ${role}`, role],
      );
      userIds.push(userId);
      const sessionToken = randomBytes(32).toString("hex");
      await db.query(
        `INSERT INTO "Session" ("sessionToken", "userId", "expires", "updatedAt")
         VALUES ($1, $2, timezone('UTC', now()) + interval '1 hour', timezone('UTC', now()))`,
        [sessionToken, userId],
      );
      await context.addCookies([
        {
          name: "authjs.session-token",
          value: sessionToken,
          url: E2E_BASE_URL,
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
      return { userId };
    });
    // Sessions, wallet cards and trackers cascade with the user.
    if (userIds.length > 0) await db.query(`DELETE FROM "User" WHERE "id" = ANY($1)`, [userIds]);
  },
});

export { expect } from "@playwright/test";
