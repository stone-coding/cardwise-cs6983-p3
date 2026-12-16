import { execFileSync } from "node:child_process";
import { assertSafeTestDatabaseUrl } from "../src/test/test-database-url";
import { E2E_DATABASE_URL } from "./env";

/** Migrates and seeds the E2E database. Refuses anything but a local `_test` database. */
export default function globalSetup() {
  assertSafeTestDatabaseUrl(E2E_DATABASE_URL);
  // prisma.config.ts prefers DATABASE_URL_UNPOOLED, so make sure an inherited one is never used.
  const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  delete env.DATABASE_URL_UNPOOLED;
  // On Windows `npx` is npx.cmd, which spawns only through a shell (ENOENT otherwise), the same
  // fix as the integration setup (#69). The arguments are fixed strings; macOS/Linux and CI are
  // unchanged.
  const shell = process.platform === "win32";
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", env, shell });
  execFileSync("npx", ["prisma", "db", "seed"], { stdio: "inherit", env, shell });
}
