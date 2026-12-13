import { defineConfig, devices } from "@playwright/test";
import { E2E_BASE_URL, E2E_PORT, serverEnv } from "./e2e/env";

/**
 * Playwright E2E (#24). Runs a production build of the app against the E2E test database.
 * Locally it uses the installed Google Chrome (`E2E_BROWSER_CHANNEL=chrome`, the default) so no
 * browser download is needed; CI installs Playwright's Chromium and sets the channel to "".
 */
const channel = process.env.E2E_BROWSER_CHANNEL ?? "chrome";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: E2E_BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}) } },
    {
      name: "mobile-375",
      use: {
        ...devices["Desktop Chrome"],
        ...(channel ? { channel } : {}),
        viewport: { width: 375, height: 812 },
      },
      grep: /@responsive/,
    },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${E2E_PORT}`,
    url: E2E_BASE_URL,
    env: serverEnv(),
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
  },
});
