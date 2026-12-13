import { defineConfig, mergeConfig } from "vitest/config";
import integration from "./vitest.integration.config";
import unit from "./vitest.config";

/**
 * Combined coverage gate (#23): unit + integration tests in one run against the PostgreSQL test
 * database, so data-access code exercised only by integration tests counts. Thresholds fail CI
 * below 70%. Reuses the integration config's test-database URL and global migrate setup.
 */
export default mergeConfig(
  integration,
  defineConfig({
    test: {
      include: ["src/**/*.test.ts"],
      exclude: ["node_modules/**"],
      coverage: {
        ...unit.test?.coverage,
        reportsDirectory: "./coverage-combined",
        thresholds: { statements: 70, branches: 70, functions: 70, lines: 70 },
      },
    },
  }),
);
