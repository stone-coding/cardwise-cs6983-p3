import type { Db } from "@/lib/db";

export type Role = "USER" | "ADMIN";
export type AuthUser = { id: string; role: Role };
export type AuthError = "UNAUTHENTICATED" | "FORBIDDEN";
export type AuthResult = { ok: true; user: AuthUser } | { ok: false; error: AuthError };

/**
 * Server-side authorization (OWASP A01). The role always comes from the database,
 * never from the client or a cached session claim.
 */
export async function authorize(
  db: Db,
  sessionUserId: string | null | undefined,
  required: Role,
): Promise<AuthResult> {
  if (!sessionUserId) return { ok: false, error: "UNAUTHENTICATED" };
  const user = await db.user.findUnique({
    where: { id: sessionUserId },
    select: { id: true, role: true },
  });
  if (!user) return { ok: false, error: "UNAUTHENTICATED" };
  if (required === "ADMIN" && user.role !== "ADMIN") return { ok: false, error: "FORBIDDEN" };
  return { ok: true, user: { id: user.id, role: user.role } };
}

/** Per-user resources (wallets, trackers) belong to exactly one user; admins included get no access. */
export function assertOwner(
  user: AuthUser,
  resourceUserId: string,
): { ok: true } | { ok: false; error: "FORBIDDEN" } {
  return user.id === resourceUserId ? { ok: true } : { ok: false, error: "FORBIDDEN" };
}
