import { describe, expect, it } from "vitest";
import { assertSafeTestDatabaseUrl } from "@/test/test-database-url";

describe("assertSafeTestDatabaseUrl (integration setup guard)", () => {
  it.each([
    "postgresql://u:p@localhost:5433/cardwise_test",
    "postgresql://u:p@127.0.0.1:5432/cardwise_test",
  ])("accepts a local *_test database: %s", (url) => {
    expect(() => assertSafeTestDatabaseUrl(url)).not.toThrow();
  });

  it.each([
    [undefined, "missing"],
    ["postgresql://u:p@localhost:5433/cardwise_dev", "not a _test database"],
    ["postgresql://u:p@db.example.neon.tech/cardwise_test", "remote host"],
    ["postgresql://u:p@localhost.evil.example/cardwise_test", "look-alike host"],
  ])("rejects %s (%s)", (...[url]) => {
    expect(() => assertSafeTestDatabaseUrl(url)).toThrow();
  });
});
