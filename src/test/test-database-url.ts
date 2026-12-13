const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Integration tests may only touch a LOCAL database whose name ends in `_test`. */
export function assertSafeTestDatabaseUrl(url: string | undefined): asserts url is string {
  if (!url) throw new Error("Integration tests need DATABASE_URL (set via TEST_DATABASE_URL)");
  const parsed = new URL(url);
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    throw new Error(`Integration tests only run against a local database, not ${parsed.hostname}`);
  }
  if (!parsed.pathname.endsWith("_test")) {
    throw new Error("Integration tests only run against a database whose name ends in _test");
  }
}
