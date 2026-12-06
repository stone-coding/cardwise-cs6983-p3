import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { authorize, type AuthResult, type AuthUser, type Role } from "./authorize";
import { signInPath } from "./route-protection";

/** Data Access Layer guards. Call these in every protected page, server action, and route handler. */
const sessionUserId = cache(async (): Promise<string | null> => {
  // Session-dependent output must never be prerendered at build time.
  await connection();
  const session = await auth();
  return session?.user?.id ?? null;
});

/** For server actions: returns a result object so the UI can show a message. */
export async function authorizeRequest(required: Role): Promise<AuthResult> {
  const userId = await sessionUserId(); // first: opts into dynamic rendering before any DB access
  return authorize(getDb(), userId, required);
}

/** For pages: anonymous users are redirected to sign-in. */
export async function requireUser(callbackUrl = "/"): Promise<AuthUser> {
  const result = await authorizeRequest("USER");
  if (!result.ok) redirect(signInPath(callbackUrl));
  return result.user;
}

/** For admin pages: anonymous users go to sign-in; signed-in non-admins get HTTP 403. */
export async function requireAdmin(callbackUrl = "/admin"): Promise<AuthUser> {
  const result = await authorizeRequest("ADMIN");
  if (!result.ok) {
    if (result.error === "UNAUTHENTICATED") redirect(signInPath(callbackUrl));
    forbidden();
  }
  return result.user;
}

/** For optional personalisation (e.g. the header); never use it to authorize. */
export async function getOptionalUser(): Promise<AuthUser | null> {
  const result = await authorizeRequest("USER");
  return result.ok ? result.user : null;
}
