import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

// Public liveness endpoint used by the production smoke stage (#26) to confirm which commit is
// live. It must expose nothing but status and the (public) git commit SHA, and must never be cached.
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/health", () => {
  it("reports ok and the deployed commit SHA, uncached", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "97c13f957a42ee43e44389378556cbb831f984a9");
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      status: "ok",
      commit: "97c13f957a42ee43e44389378556cbb831f984a9",
    });
  });

  it("reports a null commit outside Vercel", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");
    expect(await GET().json()).toEqual({ status: "ok", commit: null });
  });

  it("never exposes anything that is not a 40-character hex SHA", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "postgresql://user:pass@host/db");
    expect(await GET().json()).toEqual({ status: "ok", commit: null });
  });
});
