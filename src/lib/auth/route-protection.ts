/** Route prefixes that require a signed-in user. Matched by whole path segment. */
export const PROTECTED_PREFIXES = ["/wallet", "/optimizer", "/admin"] as const;

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export type RouteDecision = { action: "next" } | { action: "redirect"; to: string };

/**
 * Optimistic check for the Next.js proxy: it only looks at cookie presence.
 * Real authorization happens server-side in the guards (`requireUser` / `requireAdmin`).
 */
export function protectedRouteDecision(pathname: string, hasSession: boolean): RouteDecision {
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!isProtected || hasSession) return { action: "next" };
  return { action: "redirect", to: `/signin?callbackUrl=${encodeURIComponent(pathname)}` };
}

export function hasSessionCookie(cookieNames: string[]): boolean {
  return cookieNames.some((name) => SESSION_COOKIES.includes(name));
}

/** Only same-site absolute paths survive; anything that could become protocol-relative falls back to "/". */
export function safeCallbackUrl(value: string | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return "/";
  }
  return /^\/[/\\]/.test(value) || /^\/[/\\]/.test(decoded) ? "/" : value;
}
