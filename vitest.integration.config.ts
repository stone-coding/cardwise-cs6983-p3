import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Integration tests run against a real PostgreSQL test database.
 * Local default: the Docker container described in README / docs/project3/evidence/database.md.
 * CI sets TEST_DATABASE_URL to its Postgres service container.
 */
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? "postgresql://cardwise:cardwise@localhost:5433/cardwise_test";

// Always point integration tests (and the global reset) at the test database, never DATABASE_URL.
process.env.DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.int.test.ts"],
    globalSetup: ["./src/test/integration-global-setup.ts"],
    fileParallelism: false,
  },
});
