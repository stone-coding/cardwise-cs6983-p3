import { execFileSync } from "node:child_process";

/**
 * Applies the committed migrations to the integration test database before the suite runs.
 * Non-destructive (`migrate deploy`): on an empty database it creates the schema from scratch,
 * and tests use unique keys plus the idempotent seed instead of wiping data.
 */
export default function setup(): void {
  const url = process.env.DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith("_test")) {
    throw new Error("Integration tests only run against a database whose name ends in _test");
  }
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
