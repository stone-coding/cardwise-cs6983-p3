import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type Db } from "@/lib/db";
import { checkOAuthSignIn, decideSignIn } from "@/lib/auth/account-policy";
import { createAuthAdapter } from "@/lib/auth/adapter";
import { seedCatalog } from "@/lib/catalog/seed";

let db: Db;
const createdUserIds: string[] = [];

const uniqueEmail = () => `${randomUUID()}@test.invalid`;

async function userWithAccount(
  provider: string,
  email: string | null,
  role: "USER" | "ADMIN" = "USER",
) {
  const providerAccountId = randomUUID();
  const user = await db.user.create({
    data: {
      email,
      role,
      accounts: { create: { type: "oauth", provider, providerAccountId } },
    },
  });
  createdUserIds.push(user.id);
  return { user, providerAccountId };
}

async function counts() {
  return { users: await db.user.count(), accounts: await db.account.count() };
}

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  await seedCatalog(db); // insert-only; wallet rows reference catalog cards
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await db.$disconnect();
});

describe("checkOAuthSignIn: first-time users", () => {
  it("allows a new Google user with a verified email", async () => {
    expect(
      await checkOAuthSignIn(db, {
        provider: "google",
        providerAccountId: randomUUID(),
        email: uniqueEmail(),
        emailVerified: true,
      }),
    ).toEqual({ ok: true });
  });

  it("allows a new GitHub user (GitHub returns only verified primary emails)", async () => {
    expect(
      await checkOAuthSignIn(db, {
        provider: "github",
        providerAccountId: randomUUID(),
        email: uniqueEmail(),
      }),
    ).toEqual({ ok: true });
  });

  it("allows a new GitHub user without a public email", async () => {
    expect(
      await checkOAuthSignIn(db, {
        provider: "github",
        providerAccountId: randomUUID(),
        email: null,
      }),
    ).toEqual({ ok: true });
  });

  it.each([false, undefined])(
    "rejects a new Google user whose email is not verified (%s)",
    async (emailVerified) => {
      expect(
        await checkOAuthSignIn(db, {
          provider: "google",
          providerAccountId: randomUUID(),
          email: uniqueEmail(),
          emailVerified,
        }),
      ).toEqual({ ok: false, error: "EmailNotVerified" });
    },
  );

  it("rejects providers outside the allowlist", async () => {
    expect(
      await checkOAuthSignIn(db, {
        provider: "credentials",
        providerAccountId: "x",
        email: uniqueEmail(),
      }),
    ).toEqual({ ok: false, error: "AccessDenied" });
  });
});

describe("checkOAuthSignIn: returning users", () => {
  it.each(["github", "google"])("allows the same %s account to sign in again", async (provider) => {
    const { user, providerAccountId } = await userWithAccount(provider, uniqueEmail());
    expect(
      await checkOAuthSignIn(db, {
        provider,
        providerAccountId,
        email: user.email,
        emailVerified: true,
      }),
    ).toEqual({ ok: true });
  });
});

describe("checkOAuthSignIn: cross-provider email conflicts", () => {
  it("rejects Google when the email already belongs to a GitHub user, changing nothing", async () => {
    const email = uniqueEmail();
    const { user } = await userWithAccount("github", email);
    const before = await counts();
    expect(
      await checkOAuthSignIn(db, {
        provider: "google",
        providerAccountId: randomUUID(),
        email,
        emailVerified: true,
      }),
    ).toEqual({ ok: false, error: "OAuthAccountNotLinked" });
    expect(await counts()).toEqual(before);
    expect(
      await db.account.findMany({ where: { userId: user.id }, select: { provider: true } }),
    ).toEqual([{ provider: "github" }]);
  });

  it("rejects GitHub when the email already belongs to a Google user", async () => {
    const email = uniqueEmail();
    await userWithAccount("google", email);
    expect(
      await checkOAuthSignIn(db, { provider: "github", providerAccountId: randomUUID(), email }),
    ).toEqual({ ok: false, error: "OAuthAccountNotLinked" });
  });

  it("matches the existing email case-insensitively", async () => {
    const email = uniqueEmail();
    await userWithAccount("github", email);
    expect(
      await checkOAuthSignIn(db, {
        provider: "google",
        providerAccountId: randomUUID(),
        email: email.toUpperCase(),
        emailVerified: true,
      }),
    ).toEqual({ ok: false, error: "OAuthAccountNotLinked" });
  });

  it("rejects a second account of the same provider claiming an existing email", async () => {
    const email = uniqueEmail();
    await userWithAccount("github", email);
    expect(
      await checkOAuthSignIn(db, { provider: "github", providerAccountId: randomUUID(), email }),
    ).toEqual({ ok: false, error: "OAuthAccountNotLinked" });
  });
});

describe("createAuthAdapter: provisioning never trusts profile data for roles", () => {
  it("creates first-time users as USER even if the profile claims ADMIN", async () => {
    const adapter = createAuthAdapter(db);
    const created = await adapter.createUser!({
      id: "attacker-chosen-id",
      email: uniqueEmail(),
      emailVerified: null,
      name: "New User",
      image: null,
      role: "ADMIN",
    } as Parameters<NonNullable<typeof adapter.createUser>>[0]);
    createdUserIds.push(created.id);
    const stored = await db.user.findUniqueOrThrow({ where: { id: created.id } });
    expect(stored.role).toBe("USER");
    expect(stored.id).not.toBe("attacker-chosen-id");
    expect(stored.name).toBe("New User");
  });

  it("returns the same user id and keeps role and wallet for a returning account", async () => {
    const { user, providerAccountId } = await userWithAccount("google", uniqueEmail(), "ADMIN");
    await db.walletCard.create({ data: { userId: user.id, cardProductId: "cw-dining-plus" } });
    const adapter = createAuthAdapter(db);
    const returning = await adapter.getUserByAccount!({ provider: "google", providerAccountId });
    expect(returning?.id).toBe(user.id);
    const stored = await db.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { walletCards: true },
    });
    expect(stored.role).toBe("ADMIN");
    expect(stored.walletCards.map((w) => w.cardProductId)).toEqual(["cw-dining-plus"]);
  });
});

describe("decideSignIn: the Auth.js signIn callback result (finding #2 on #47)", () => {
  it("denies when Auth.js passes no account", async () => {
    expect(await decideSignIn(db, { user: { email: uniqueEmail() }, account: null })).toBe(false);
  });

  it("returns true for an allowed first-time sign-in", async () => {
    expect(
      await decideSignIn(db, {
        user: { email: uniqueEmail() },
        account: { provider: "google", providerAccountId: randomUUID() },
        profile: { email_verified: true },
      }),
    ).toBe(true);
  });

  it("redirects a cross-provider email conflict to /signin with the error code", async () => {
    const email = uniqueEmail();
    await userWithAccount("github", email);
    expect(
      await decideSignIn(db, {
        user: { email },
        account: { provider: "google", providerAccountId: randomUUID() },
        profile: { email_verified: true },
      }),
    ).toBe("/signin?error=OAuthAccountNotLinked");
  });

  it("redirects an unverified Google email to /signin with the error code", async () => {
    expect(
      await decideSignIn(db, {
        user: { email: uniqueEmail() },
        account: { provider: "google", providerAccountId: randomUUID() },
        profile: { email_verified: false },
      }),
    ).toBe("/signin?error=EmailNotVerified");
  });
});

describe("createAuthAdapter: email normalisation (finding #3 on #47)", () => {
  it("stores first-time emails in lower case so the unique index blocks case variants", async () => {
    const adapter = createAuthAdapter(db);
    const local = randomUUID();
    const created = await adapter.createUser!({
      id: "",
      email: `${local.toUpperCase()}@Test.Invalid`,
      emailVerified: null,
    });
    createdUserIds.push(created.id);
    const stored = await db.user.findUniqueOrThrow({ where: { id: created.id } });
    expect(stored.email).toBe(`${local.toLowerCase()}@test.invalid`);
    await expect(
      adapter.createUser!({ id: "", email: `${local}@test.invalid`, emailVerified: null }),
    ).rejects.toThrow();
  });
});
