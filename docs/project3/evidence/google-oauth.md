# Google OAuth alongside GitHub (#47)

Approved by the owner on 2026-12-06 as a Sprint 1 enhancement to #3, because CardWise targets general consumers. The scope is frozen to two providers.

## Design
- **Providers** (`src/lib/auth/providers.ts`): Google (`openid email profile`), then GitHub (Auth.js default scopes). The sign-in page lists "Continue with Google" first and "Continue with GitHub" second, with inline SVG brand icons. Provider ids are allowlisted on the server.
- **No email-based linking.** `allowDangerousEmailAccountLinking` stays off, and a test asserts it for both providers.
- **Account-conflict policy** (`decideSignIn` / `checkOAuthSignIn` in `src/lib/auth/account-policy.ts`) runs in the Auth.js `signIn` callback **before any row is written**:
  - the same provider account returning → allowed, keeping its user id, role and wallet
  - a new provider account whose email already belongs to **any** user (case-insensitive) → `/signin?error=OAuthAccountNotLinked`, with no new user, no new account and no change to the existing user
  - a new Google account with `email_verified` not `true` → `/signin?error=EmailNotVerified`
- **Role-safe provisioning** (`src/lib/auth/adapter.ts`): `createUser` writes only `name`, `email` (lower-cased), `emailVerified` and `image`. The id and role come from database defaults (`cuid()`, `USER`), so nothing in an OAuth profile can grant ADMIN.
- **Error UX:** Auth.js errors route to `/signin`. Known codes map to friendly text and anything else to a generic message, using an own-property lookup only.
- **Unchanged:** database sessions, `requireUser`/`requireAdmin`, `assertOwner`, `safeCallbackUrl`, the proxy, sign-out.

## TDD
| Step | Commit | Output |
|---|---|---|
| RED | `a6534cb` | [01-red.txt](google-oauth/01-red.txt) (modules missing) |
| GREEN | `ad68f73` | [02-green.txt](google-oauth/02-green.txt): unit 196, integration 65 |
| REFACTOR | `0a77289` | [03-refactor.txt](google-oauth/03-refactor.txt) |
| RED (security review) | see the PR | [04-red-security-review.txt](google-oauth/04-red-security-review.txt): 10 failing |
| GREEN (security review) | `f0a8dd9` | [05-green-security-review.txt](google-oauth/05-green-security-review.txt): unit 201, integration 70 |

## Security-reviewer run and triage
Full report: [agents-runs/security-review-issue-47.md](agents-runs/security-review-issue-47.md). The verdict was "changes requested", and both required findings are fixed.

| # | Finding | Triage |
|---|---|---|
| 1 | `?error=__proto__` / `constructor` returned non-strings to React | **Fixed** (`Object.hasOwn`), with 5 tests that failed first |
| 2 | `signIn` callback wiring untested | **Fixed:** extracted `decideSignIn`, with 4 integration tests (no account, allowed, conflict, unverified) |
| 3 | Case-variant emails could slip past the case-sensitive unique index in a race | **Fixed:** new users' emails are lower-cased, and a test shows the unique index now rejects a case variant |
| 4 | GitHub email may fall back to an unverified `emails[0]` | **Confirmed** in `@auth/core/providers/github.js`. **Accepted:** a matching email is only ever *rejected*, never linked, so there is no takeover path. The worst case is someone holding an unverified copy of another person's email blocking that person's first sign-in with the other provider. The comment is corrected. |
| 5 | OAuth tokens stored in plaintext by the adapter | **Existing behaviour, accepted** (see #2's triage); no tokens are used or logged |

## Verification plan
- Preview sign-ins go through **production's** `/api/auth/callback/<provider>` (`AUTH_REDIRECT_PROXY_URL`). Google on a preview therefore needs the Google provider in production first.
- **Google** is verified locally (`http://localhost:3000`, against a real Postgres) before the merge, and in production after the merge.
- **GitHub** is verified on the #47 Preview (regression) and in production.
- Results are appended below as they happen.

## Manual verification
_Pending._
