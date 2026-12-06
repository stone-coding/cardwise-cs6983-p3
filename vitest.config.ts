import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Integration tests need PostgreSQL; they run via `npm run test:integration`.
    exclude: ["src/**/*.int.test.ts", "node_modules/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      include: ["src/**"],
      exclude: ["src/**/*.test.ts", "src/generated/**", "src/test/**"],
      // No threshold yet: the 70% gate is owned by issue #23.
    },
  },
});
