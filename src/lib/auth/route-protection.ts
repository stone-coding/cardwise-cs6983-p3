/** Route prefixes that require a signed-in user. Matched by whole path segment. */
export const PROTECTED_PREFIXES = ["/wallet", "/optimizer", "/admin"] as const;

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

/** The sign-in page URL that returns the user to `callbackPath` afterwards. */
export function signInPath(callbackPath: string): string {
  return `/signin?callbackUrl=${encodeURIComponent(callbackPath)}`;
}

export type RouteDecision = { action: "next" } | { action: "redirect"; to: string };

/**
 * Optimistic check for the Next.js proxy: it only looks at cookie presence.
 * Real authorization happens server-side in the guards (`requireUser` / `requireAdmin`).
 */
export function protectedRouteDecision(pathname: string, hasSession: boolean): RouteDecision {
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (!isProtected || hasSession) return { action: "next" };
  return { action: "redirect", to: signInPath(pathname) };
}

export function hasSessionCookie(cookieNames: string[]): boolean {
  return cookieNames.some((name) => SESSION_COOKIES.includes(name));
}

const MAX_DECODE_PASSES = 3;
// Browsers strip or reinterpret these (e.g. "/\t/x" -> "//x"). Raw input may contain no whitespace;
// decoded forms may contain spaces (a legitimate "%20") but never control characters.
const RAW_UNSAFE = /[\s\x00-\x1f\x7f]/;
const DECODED_UNSAFE = /[\x00-\x1f\x7f]/;
const PROTOCOL_RELATIVE = /^\/[/\\]/;

/**
 * Only same-site absolute paths survive; anything that could become protocol-relative,
 * at any decoding depth, falls back to "/".
 */
export function safeCallbackUrl(value: string | undefined): string {
  if (!value || !value.startsWith("/") || RAW_UNSAFE.test(value)) return "/";
  let current = value;
  for (let pass = 0; pass <= MAX_DECODE_PASSES; pass++) {
    if (DECODED_UNSAFE.test(current) || PROTOCOL_RELATIVE.test(current)) return "/";
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return "/";
    }
    if (next === current) break;
    if (pass === MAX_DECODE_PASSES) return "/"; // still changing: suspiciously deep encoding
    current = next;
  }
  // Final belt-and-braces check: resolving against a dummy origin must stay on that origin.
  return new URL(value, "http://cardwise.invalid").origin === "http://cardwise.invalid"
    ? value
    : "/";
}
