# Authentication and authorization (#3)

## Design
- **Sign-in:** Auth.js v5 (`next-auth@5.0.0-beta.32`) with the GitHub OAuth provider and the Prisma adapter, using database sessions (`src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/signin/page.tsx`).
- **Roles:** `User.role` is `USER` (default) or `ADMIN`. There is no self-service admin signup. To grant admin to an existing user, run on the target database:
  `UPDATE "User" SET role = 'ADMIN' WHERE email = '<email>';`
- **Server-side guards** (`src/lib/auth/guards.ts`, the Next 16 "Data Access Layer" pattern):
  - `requireUser()`: anonymous users are redirected to `/signin`.
  - `requireAdmin()`: anonymous users go to `/signin`; signed-in non-admins get **HTTP 403** via `forbidden()`.
  - `authorizeRequest(role)`: returns a result object for server actions and route handlers.
  - All three call `authorize()`, which reads the role from the DB on every request.
  - `assertOwner()` rejects cross-user access to wallets and trackers, for admins too.
- **Proxy:** `src/proxy.ts` makes an optimistic redirect for `/wallet`, `/optimizer` and `/admin` when there's no session cookie. It never makes the security decision.

## TDD commits
| Cycle | RED | GREEN | REFACTOR |
|---|---|---|---|
| 1. Roles, ownership, proxy decision | `e3f4c4e` ([output](auth/01-red.txt)) | `db8e2c8` ([output](auth/02-green.txt)) | — |
| 2. Open-redirect-safe callback URLs | `2e825e1` ([output](auth/03-red-open-redirect.txt)) | `feb4fb2` ([output](auth/04-green-open-redirect.txt)) | `0e96aba` ([output](auth/05-refactor.txt)) |

Cycle 2 came from a real finding: the original inline check accepted `/\evil.example`, which browsers normalise to a protocol-relative URL.

## Acceptance criteria evidence
| Criterion | Evidence |
|---|---|
| Anonymous access to protected pages redirects to sign-in | [`auth/06-http-redirects.txt`](auth/06-http-redirects.txt): `next start` gives `/wallet`, `/optimizer` and `/admin/cards` → 307 `/signin?callbackUrl=…`; `/` → 200. Server guards: `requireUser()` redirects too. |
| A USER calling an admin action is rejected server-side | `authorize.int.test.ts` "denies a USER calling an admin action (FORBIDDEN)"; `requireAdmin()` → `forbidden()` (403) |
| User A cannot read or change User B's data (IDOR) | `assertOwner` tests (other user and admin are both denied). Wallet-level IDOR integration tests are in #4. |
| Session secret comes from env only | Auth.js reads `AUTH_SECRET` / `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` from the environment; [`auth/07-no-hardcoded-secret.txt`](auth/07-no-hardcoded-secret.txt) |
| Integration tests for anonymous, USER, ADMIN and cross-user access | `src/lib/auth/authorize.int.test.ts` (real PostgreSQL): integration 21/21 |
| Real sign-in round trip | Passed. Manual check by Haomiao on 2026-12-06 at 09:46 PST: GitHub sign-in, then sign-out, then `/wallet` redirects to sign-in. See [`manual-verification-2026-12-06.md`](manual-verification-2026-12-06.md). |

## Integration fix found while wiring #4
`b211161` fix(auth): `authorizeRequest` evaluated `getDb()` before awaiting the session, so the build tried to prerender guarded pages and touched the DB at build time. It now awaits the session first and calls `connection()`. The fix lands on `feat/4-wallet-persistence`, which merges after `feat/3-auth`.

## Environment variables (names only)
`AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, plus `AUTH_REDIRECT_PROXY_URL` on Vercel previews so a single GitHub OAuth callback serves every preview URL (#17).

## Security-reviewer run and triage (#13 / #14)
Full report: [`agents-runs/security-review-issue-3.md`](agents-runs/security-review-issue-3.md). No Critical or High findings.

| # | Finding | Triage |
|---|---|---|
| 1 | Guard wrappers (`requireUser`, `requireAdmin`, `authorizeRequest`) untested | **Fixed** in `209d965`: `guards.test.ts` covers the anonymous redirect, 403 for a non-admin, pass-through of the session id, and `getOptionalUser`. These are characterization tests and passed on first run, as the commit says. The underlying `authorize()` is covered by integration tests. |
| 2 | Confirm no sign-in path creates an ADMIN | **Verified:** `User.role` is `@default(USER)` in `prisma/schema.prisma`, and no code path sets `ADMIN`. Admins are promoted manually in the DB (#22). `allowDangerousEmailAccountLinking` stays off. |
| 3 | `PrismaAdapter` double cast | **Justified.** The cast works around a type mismatch between Prisma 7's generated client and the adapter's declared type. The adapter's runtime create-user, create-account and create-session flow was exercised end-to-end by the real GitHub sign-in on 2026-12-06 (see the manual verification on #4). An adapter integration test would need a mocked OAuth provider and is out of Sprint 1 scope. |
| 4 | `safeCallbackUrl` decoded only once and ignored control characters | **Fixed:** RED `209d965` ([output](auth/08-red-security-review.txt)) then GREEN ([output](auth/09-green-security-review.txt)) |
| 5 | Proxy trusts cookie presence | **By design** (an optimistic redirect only). Every protected page and action calls a server guard. |
| 6 | `next-auth` is a beta | **Justified.** Auth.js v5 is distributed only as `5.0.0-beta.x`, and it is the version that supports the Next.js 16 App Router. It is exact-pinned, and `npm audit --audit-level=high` reports 0 vulnerabilities. |
| 7 | `experimental.authInterrupts`; no security headers | `authInterrupts` is required for `forbidden()`. **Security headers are deferred** to the hardening issue in a later sprint. |
