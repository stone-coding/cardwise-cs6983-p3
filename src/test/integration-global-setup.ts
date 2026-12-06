import { execFileSync } from "node:child_process";
import { assertSafeTestDatabaseUrl } from "./test-database-url";

/**
 * Applies the committed migrations to the integration test database before the suite runs.
 * Non-destructive (`migrate deploy`): on an empty database it creates the schema from scratch,
 * and tests use unique keys plus the idempotent seed instead of wiping data.
 */
export default function setup(): void {
  const url = process.env.DATABASE_URL;
  assertSafeTestDatabaseUrl(url);
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
