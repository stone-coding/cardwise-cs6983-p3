import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads .env automatically. Load it for local CLI use only when
// DATABASE_URL is not already provided (CI, Vercel, and integration tests set it explicitly).
if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection; Neon's Vercel integration provides
    // DATABASE_URL_UNPOOLED. The app itself uses the pooled DATABASE_URL via src/lib/db.ts.
    // Empty only for commands that never connect (e.g. `prisma generate` during install).
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
