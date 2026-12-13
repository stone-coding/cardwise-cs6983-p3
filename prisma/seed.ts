import { createPrismaClient } from "../src/lib/db";
import { seedCatalog } from "../src/lib/catalog/seed";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const db = createPrismaClient(url);
seedCatalog(db)
  .then(() => console.log("Seeded curated card catalog"))
  .finally(() => db.$disconnect());
