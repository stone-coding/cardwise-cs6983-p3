import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type Db } from "@/lib/db";
import { assertOwner, authorize } from "@/lib/auth/authorize";

let db: Db;
let userId: string;
let adminId: string;

async function createUser(role: "USER" | "ADMIN"): Promise<string> {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.invalid`, role } });
  return user.id;
}

beforeAll(async () => {
  db = createPrismaClient(process.env.DATABASE_URL!);
  userId = await createUser("USER");
  adminId = await createUser("ADMIN");
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: [userId, adminId] } } });
  await db.$disconnect();
});

describe("authorize: anonymous", () => {
  it.each([null, undefined, ""])(
    "rejects %s as UNAUTHENTICATED for USER and ADMIN",
    async (sessionUserId) => {
      expect(await authorize(db, sessionUserId, "USER")).toEqual({
        ok: false,
        error: "UNAUTHENTICATED",
      });
      expect(await authorize(db, sessionUserId, "ADMIN")).toEqual({
        ok: false,
        error: "UNAUTHENTICATED",
      });
    },
  );

  it("rejects a session whose user no longer exists", async () => {
    expect(await authorize(db, "deleted-user-id", "USER")).toEqual({
      ok: false,
      error: "UNAUTHENTICATED",
    });
  });
});

describe("authorize: roles are enforced server-side", () => {
  it("allows a USER to reach user features", async () => {
    expect(await authorize(db, userId, "USER")).toEqual({
      ok: true,
      user: { id: userId, role: "USER" },
    });
  });

  it("denies a USER calling an admin action (FORBIDDEN)", async () => {
    expect(await authorize(db, userId, "ADMIN")).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("allows an ADMIN to reach admin and user features", async () => {
    expect(await authorize(db, adminId, "ADMIN")).toEqual({
      ok: true,
      user: { id: adminId, role: "ADMIN" },
    });
    expect(await authorize(db, adminId, "USER")).toEqual({
      ok: true,
      user: { id: adminId, role: "ADMIN" },
    });
  });

  it("reads the role from the database on every call (a demoted admin loses access)", async () => {
    const demoted = await createUser("ADMIN");
    await db.user.update({ where: { id: demoted }, data: { role: "USER" } });
    expect(await authorize(db, demoted, "ADMIN")).toEqual({ ok: false, error: "FORBIDDEN" });
    await db.user.delete({ where: { id: demoted } });
  });
});

describe("assertOwner: per-user resources (IDOR)", () => {
  it("allows the owner", () => {
    expect(assertOwner({ id: userId, role: "USER" }, userId)).toEqual({ ok: true });
  });

  it("denies another user", () => {
    expect(assertOwner({ id: userId, role: "USER" }, adminId)).toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
  });

  it("denies an admin too: admins manage the catalog, not other users' wallets", () => {
    expect(assertOwner({ id: adminId, role: "ADMIN" }, userId)).toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
  });
});
