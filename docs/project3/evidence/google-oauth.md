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
| RED (security review) | `ae2118a` | [04-red-security-review.txt](google-oauth/04-red-security-review.txt): 10 failing |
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

## Manual verification (2026-12-06, PST)

Each item says how it is known:
- **Confirmed (owner):** Haomiao saw it in the browser or the Neon console. Haomiao captured screenshots locally; they are not committed.
- **Confirmed (Claude):** read through HTTP, the Vercel connector, or local database counts. No personal data was read.
- **Inference:** a conclusion drawn from the confirmed facts.

### Local (feat/47 @ `050887f`, http://localhost:3000, Docker Postgres `cardwise_dev`)
Also posted on [PR #50](https://github.com/stone-coding/cardwise-cs6983-p3/pull/50#issuecomment-7463970719).

| Check | How known | Result |
|---|---|---|
| Providers | Confirmed (Claude) | `/api/auth/providers` → 200, `google,github` |
| First-time Google sign-in provisions a USER | Confirmed (owner + DB counts) | One Google-linked user, role `USER`, created 11:56 |
| Returning Google user | Confirmed (dev-server log + DB) | Two Google callbacks; still one Google-linked user, wallet row kept |
| No email-based merging | Confirmed (DB) | 0 users with more than one linked account |
| Protected routes | Confirmed (Claude) | `/wallet` and `/optimizer` → 307 to `/signin?callbackUrl=…` |
| Conflict message rendering | Confirmed (Claude) | `/signin?error=OAuthAccountNotLinked` shows the "continue with the provider you originally used" message; `?error=__proto__` shows the generic message |

### Production (merge `d0f571c`, deployment `dpl_7D5f…`)
| Check | How known | Result |
|---|---|---|
| Build and health | Confirmed (Claude) | READY; "No pending migrations to apply"; seed ran; `/api/auth/providers` → 200 with `google` and `github` and production callback URLs; no runtime errors |
| Google sign-in | Confirmed (owner) | Signed in; Dining Plus added |
| GitHub sign-in | Confirmed (owner) | Signed in as a **separate** user; Grocery Saver added |
| User isolation | Confirmed (owner) | Signing back in with Google showed only Dining Plus, not the GitHub user's wallet |
| Sign-out + protected route | Confirmed (owner) | After sign-out, `/wallet` redirected to `/signin` |

### Wallets survive a redeploy
| Check | How known | Result |
|---|---|---|
| Redeploy | Confirmed (Claude) | `dpl_GpsM5Lf29paUrG7oPNJTmnwvksti`: same commit `d0f571c`, rebuilt without the build cache, "No pending migrations to apply", insert-only seed; READY at 12:12 and serving the production domain |
| Google wallet after the redeploy | Confirmed (owner) | Dining Plus intact (after the intermittent conflict below) |
| GitHub wallet after the redeploy | Confirmed (owner) | Grocery Saver intact |

### Fresh Preview and database isolation
| Check | How known | Result |
|---|---|---|
| Fresh Preview | Confirmed (Claude) | `dpl_FVwNLZqXmW7okZFZVUtbqbS5afND`, created through the Vercel API from commit `d0f571c` with git ref `docs/47-oauth-verification`; READY |
| OAuth returns to the Preview | Confirmed (Claude, runtime log) | Google `GET /api/auth/callback/google` at 12:19:55 and the next page load were served by `dpl_FVwN…` (environment `preview`) on the preview domain |
| Google and GitHub sign-in on the Preview | Confirmed (owner) | Both succeeded |
| Neon branches | Confirmed (owner, Neon console) | `main` (default, production), `preview/docs/47-oauth-verification`, `preview/docs/48-privacy-terms`, `preview/feat/17-vercel-preview`, `preview/feat/47-google-oauth` |
| Initial Preview wallets | Confirmed (owner) | Identical to production (Dining Plus; Grocery Saver) |
| Write isolation | Confirmed (owner) | Added Flat Two on the Preview: Preview showed Dining Plus + Flat Two, production still showed only Dining Plus. Flat Two was then removed from the Preview. |

**Inference:** the preview branch was created from production `main` after the production wallets existed, so it started as a copy of that data. Writes after that stayed on the preview branch. The identical starting wallets come from that copy, not from a shared connection. Vercel lists no branch-scoped database variables (as in #17), so the branch binding itself was only seen in the Neon console and through the write test.

### Same-email conflict: testing limitation
Haomiao's GitHub primary email (Northeastern) differs from the Google email (Gmail), so a real same-email cross-provider conflict cannot be reproduced with the owner's accounts. That scenario is covered only by the integration tests in `src/lib/auth/account-policy.int.test.ts`: both directions, a case-insensitive match, a second GitHub account, and `decideSignIn` returning `/signin?error=OAuthAccountNotLinked` with user and account counts unchanged.

### Intermittent conflict after the redeploy (not fixed; uncertainty remains)
**Observed (owner):** after the redeploy, signing in with the same Google account showed the email-conflict message while the header still said "Signed in". GitHub still worked. After several retries, Google sign-in succeeded again with Dining Plus intact.

**Observed (Claude, runtime log):** at 12:14:58, `GET /api/auth/callback/google` on `dpl_GpsM…` logged `[auth][error] OAuthAccountNotLinked: The account is already associated with another user`.

**Analysis:**
- That message comes from Auth.js itself (`@auth/core/lib/actions/callback/handle-login.js`), not from CardWise's email-conflict policy, which rejects with a redirect and logs nothing.
- Auth.js throws it only when the incoming Google account **is** found by (provider, providerAccountId) **and** the request carries a valid database session for a **different** user. So the Google account and its user link were intact.
- The "Signed in" header shows that a session existed.

**Inference:** the most likely cause is a still-active GitHub-user session in the browser when "Continue with Google" was clicked. When that session was gone, sign-in worked again.

**Uncertainty:** the session cookie actually sent cannot be seen in the logs, so this is not proven.

**Known limitations, recorded and not changed** (the owner froze auth scope; no speculative changes):
- Auth.js uses the same `OAuthAccountNotLinked` code for this case as CardWise uses for an email conflict, so the page shows the email-conflict wording, which is misleading here.
- `/signin` offers both providers while a user is already signed in.
- No data was lost or merged.

**Suggested follow-up (not scheduled):** a separate CardWise error code for email conflicts, and a "sign out first" state on `/signin`.

## Status
All #47 acceptance criteria are met. **The authentication module is frozen** (owner decision, 2026-12-06): exactly Google and GitHub, no further auth features.
