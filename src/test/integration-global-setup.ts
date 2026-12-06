import { execFileSync } from "node:child_process";

/** Rebuilds the test database from the migrations before the integration suite runs. */
export default function setup(): void {
  const url = process.env.DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith("_test")) {
    throw new Error("Refusing to reset a database whose name does not end in _test");
  }
  execFileSync("npx", ["prisma", "migrate", "reset", "--force"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
