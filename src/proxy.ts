import { NextResponse, type NextRequest } from "next/server";
import { hasSessionCookie, protectedRouteDecision } from "@/lib/auth/route-protection";

/** Optimistic redirect only (cookie presence). Server-side guards do the real authorization. */
export function proxy(request: NextRequest) {
  const cookieNames = request.cookies.getAll().map((c) => c.name);
  const decision = protectedRouteDecision(request.nextUrl.pathname, hasSessionCookie(cookieNames));
  return decision.action === "redirect"
    ? NextResponse.redirect(new URL(decision.to, request.url))
    : NextResponse.next();
}

export const config = {
  matcher: ["/wallet/:path*", "/optimizer/:path*", "/admin/:path*"],
};
