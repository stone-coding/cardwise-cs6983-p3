import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

export type Db = PrismaClient;

export function createPrismaClient(connectionString: string): Db {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalForDb = globalThis as unknown as { cardwiseDb?: Db };

/** Lazily created singleton for the app; reused across hot reloads in development. */
export function getDb(): Db {
  if (!globalForDb.cardwiseDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForDb.cardwiseDb = createPrismaClient(url);
  }
  return globalForDb.cardwiseDb;
}
