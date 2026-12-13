import { beforeEach, describe, expect, it, vi } from "vitest";

// /cpp is outside the proxy matcher (auth is frozen, #47), so requireUser() in the page is the only
// gate (DoD §3 A01). Security-reviewer finding #1 on #6.
const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  parseCppInput: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/cpp/parse-cpp-input", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cpp/parse-cpp-input")>();
  mocks.parseCppInput.mockImplementation(actual.parseCppInput);
  return { parseCppInput: mocks.parseCppInput };
});

const { default: CppPage } = await import("@/app/cpp/page");

const QUERY = { cashPrice: "500", taxesFees: "50", pointsRequired: "30000" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/cpp page authorization", () => {
  it("redirects anonymous users to sign-in before reading or parsing the query", async () => {
    // The real requireUser throws Next's redirect error for anonymous users.
    const redirect = new Error("NEXT_REDIRECT");
    mocks.requireUser.mockRejectedValue(redirect);

    await expect(CppPage({ searchParams: Promise.resolve(QUERY) })).rejects.toBe(redirect);
    expect(mocks.requireUser).toHaveBeenCalledWith("/cpp");
    expect(mocks.parseCppInput).not.toHaveBeenCalled();
  });

  it("checks the signed-in user with the /cpp callback before parsing the query", async () => {
    mocks.requireUser.mockResolvedValue({ id: "u1", role: "USER" });

    await expect(CppPage({ searchParams: Promise.resolve(QUERY) })).resolves.toBeTruthy();
    expect(mocks.requireUser).toHaveBeenCalledWith("/cpp");
    expect(mocks.parseCppInput).toHaveBeenCalledOnce();
    expect(mocks.requireUser.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.parseCppInput.mock.invocationCallOrder[0],
    );
  });
});
