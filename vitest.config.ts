import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Hook tests live next to the hooks they test (.claude/hooks/*.test.mjs).
    include: ["src/**/*.test.ts", ".claude/hooks/**/*.test.mjs"],
    // Integration tests need PostgreSQL; they run via `npm run test:integration`.
    exclude: ["src/**/*.int.test.ts", "node_modules/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      include: ["src/**"],
      // Scope of the Vitest coverage gate (#23), documented in docs/project3/evidence/coverage.md.
      // Logic, data access, server actions and server pages count. The node test environment
      // cannot render React client components, so components other than `page.tsx`, layouts,
      // and loading/error boundaries are verified by Playwright E2E (#24) instead, along with the
      // Auth.js wiring files (their logic lives in the tested src/lib/auth modules).
      exclude: [
        "src/**/*.test.ts",
        "src/generated/**",
        "src/test/**",
        "src/app/**/!(page).tsx",
        "src/auth.ts",
        "src/proxy.ts",
        "src/app/api/auth/**",
      ],
    },
  },
});
