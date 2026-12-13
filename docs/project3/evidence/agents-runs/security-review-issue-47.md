# security-reviewer run on the #47 diff (2026-12-06, headless, feat-47 worktree)

Command: `claude -p --allowedTools "Bash(git diff:*)" Agent Read Grep Glob -- "Run: git diff feat/17-vercel-preview...feat/47-google-oauth ... delegate to the security-reviewer subagent ... passing it the COMPLETE diff text verbatim ..."`. The branch was checked out, so the agent could read the surrounding code.

Report as returned (the first line is the orchestrating session's status line):

The security-reviewer subagent is running in the background on the full diff. I'll output its report verbatim when it finishes.

## Security review: provided diff, branch feat/47-google-oauth (8 files reviewed)

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A03 / A05 (input handling, availability) | src/lib/auth/providers.ts:32-39 and src/app/signin/page.tsx (`error` from `searchParams`) | `ERROR_MESSAGES[code] ?? GENERIC_ERROR` indexes a plain object literal with an attacker-controlled query value. `?error=__proto__` returns `Object.prototype`, an object that React cannot render, so the page should throw. `?error=constructor` or `?error=toString` return functions, which are also not valid React children. This is my reading of the code, since I could not run it. The tests in `providers.test.ts` only cover `"something-else"`. The impact is limited to a crashed or blank sign-in page, and it is not an XSS or data issue. | Look up with `Object.hasOwn(ERROR_MESSAGES, code)`, or use a `Map` or a `Object.create(null)` table. Add `it.each(["__proto__","constructor","toString","hasOwnProperty"])` cases that expect the generic message. |
| 2 | Medium | A01 / A07 (missing test) | src/auth.ts:19-23 | The `signIn` callback is the only enforcement point for the conflict and email-verification policy. It has no unit test for `!account` returning `false`, a rejected decision returning `/signin?error=...`, or an accepted decision returning `true`. `account-policy.int.test.ts` tests `checkOAuthSignIn` directly, not the wiring. | Extract the callback or test it with `vi.mock`. Cover `account` undefined, each error code, and the success path. |
| 3 | Low | A07 (race / hardening) | src/lib/auth/account-policy.ts:56-63 | Conflict detection is check-then-act, and the lookup is case-insensitive while the DB `User.email @unique` is case-sensitive (schema.prisma:30). Two concurrent first sign-ins from different providers with emails that differ only in case could both pass, and the DB would not block the second user. This is not a takeover, because accounts are never merged. It could create a duplicate user. | Normalize emails to lower case on create in `createAuthAdapter.createUser`, or add a unique index on `lower(email)`. |
| 4 | Info | A07 | src/lib/auth/account-policy.ts:6, src/lib/auth/account-policy.int.test.ts:35 | The comment "GitHub only returns verified emails" is stated as fact. The Auth.js GitHub provider may fall back to `emails[0]` when no primary email is found. I did not verify this in `node_modules`. Because conflicts are rejected and not linked, the practical risk is low. | Soften the comment, or verify the provider behavior. |
| 5 | Info | A02 / A04 | prisma/schema.prisma:47-52 | The adapter's `linkAccount` stores OAuth `access_token`, `refresh_token` and `id_token` in plaintext. This is existing behavior and Google adds an `id_token`. It is not a PAN, CVV, bank credential or SSN. | Optional hardening: drop unused tokens in a `linkAccount` override. |

### Per-category result
- A01 Access control / IDOR: Finding #2. I checked the adapter `createUser` (src/lib/auth/adapter.ts:15-26). It uses an explicit allowlist of fields. The `id` and `role` come from the DB defaults (`@default(cuid())`, `@default(USER)`), so a profile cannot grant ADMIN. A test covers this. This diff adds no wallet, tracker or catalog routes, so there are no new IDOR or `requireUser` surfaces. `session.user.id` still comes from the DB user.
- A03 Injection / validation: Finding #1. The provider id is checked against the server-side allowlist in `checkOAuthSignIn` and in the sign-in server action. `redirectTo` goes through `safeCallbackUrl` (I did not re-read its body, since it is unchanged). The callback return `/signin?error=${decision.error}` interpolates only the typed enum values. Prisma access is parameterized, with no raw SQL, `eval` or `child_process`.
- A04 Sensitive data (PAN/CVV/bank/SSN): No findings. I saw no card-number, CVV, bank or SSN fields. The diff has no 13 to 19 digit literals. Test emails use `@test.invalid`.
- A05 Misconfiguration / secrets / workflow permissions: No findings in the diff. A grep of the repo, excluding node_modules, .next and src/generated, found no Google client ids or secrets. The code reads `AUTH_GOOGLE_*` and `AUTH_GITHUB_*` from the environment only. `allowDangerousEmailAccountLinking` is not set. The Google scope is minimal (`openid email profile`). The diff changes no workflows.
- A06 Dependencies pinned & audited: `package.json` is not in the diff. The existing pins are exact (`next-auth` 5.0.0-beta.32, `@auth/prisma-adapter` 2.11.3). Google is a built-in provider, so no new dependency is needed. I could not run `npm audit`.
- XSS: No findings. Provider icons are inline JSX SVG with no `dangerouslySetInnerHTML` or `innerHTML`. The error message is rendered through React escaping from a fixed table, apart from the prototype-key issue in #1.
- Other: I saw no logging of tokens or profile data. The error page maps unknown codes to a generic message, and the tests assert it does not echo the code.

### Not verified
- `.env.example` was unreadable here (the read was denied), so I could not confirm that `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` are documented there by name only. I also did not verify that `.gitignore` still ignores `.env*`.
- `npm audit`, the CI gitleaks result and the integration tests were not run (read-only agent).
- The Auth.js GitHub and Google provider internals in node_modules were not inspected (see #4).
- `safeCallbackUrl` and `src/lib/auth/guards.ts` were not re-read, because they are unchanged.
- The diff excluded `package-lock.json` and `docs/**`.

### Verdict
Changes requested: fix finding #1 and add the test for #2. Findings #3 to #5 are optional hardening.
