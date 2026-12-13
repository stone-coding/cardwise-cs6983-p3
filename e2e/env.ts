import { randomBytes } from "node:crypto";

/**
 * E2E environment. The database must be a LOCAL database whose name ends in `_test`
 * (checked in global setup); CI points E2E_DATABASE_URL at its Postgres service container.
 * The values below are throwaway test-only settings, not secrets.
 */
export const E2E_PORT = 3100;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgresql://cardwise:cardwise@localhost:5433/cardwise_e2e_test";

/** Environment for the app server under test. OAuth providers are never contacted in E2E. */
export function serverEnv(): Record<string, string> {
  return {
    DATABASE_URL: E2E_DATABASE_URL,
    AUTH_SECRET: process.env.E2E_AUTH_SECRET ?? randomBytes(32).toString("hex"),
    AUTH_URL: E2E_BASE_URL,
    AUTH_TRUST_HOST: "true",
    AUTH_GOOGLE_ID: "e2e-placeholder",
    AUTH_GOOGLE_SECRET: "e2e-placeholder",
    AUTH_GITHUB_ID: "e2e-placeholder",
    AUTH_GITHUB_SECRET: "e2e-placeholder",
  };
}
