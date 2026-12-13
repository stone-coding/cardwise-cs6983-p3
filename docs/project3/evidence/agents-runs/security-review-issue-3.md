# security-reviewer run on the #3 diff (2026-12-06, headless, feat-13 worktree)

Command: `claude -p --allowedTools "Bash(git diff:*)" Agent Read Grep Glob -- "Run: git diff origin/feat/2-prisma-postgres...origin/feat/3-auth -- . :!package-lock.json :!docs/** :!src/generated/** and then delegate to the security-reviewer subagent ..."`

Report as returned (the first line is the orchestrating session's status line):

The security-reviewer subagent is still running. I'll output its report verbatim once it finishes.

## Security review: provided diff, PR for issue #3 stacked on #2 (11 files reviewed)

The diff files are not in this worktree, which is on `feat/13-security-reviewer`. A Glob for `src/auth.ts`, `src/proxy.ts`, `prisma/schema.prisma`, `.env.example` and the workflows found only `.gitignore`. I reviewed the diff text you pasted and did not read the surrounding code in the repository.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A01 | `src/lib/auth/guards.ts` (whole file); `src/lib/auth/authorize.int.test.ts` | `requireUser`, `requireAdmin` and `authorizeRequest` have no tests. The integration tests cover only `authorize()` and `assertOwner()`. Nothing tests the redirect on anonymous access, `forbidden()` for a non-admin, or the `cache()`-wrapped session lookup. | Add tests that mock `auth()` and assert the redirect for an anonymous user and the 403 for a USER calling `requireAdmin`. Add denial tests for each protected page or action when it lands. |
| 2 | Medium | A07 / A04 | `src/auth.ts:17` | `GitHub` is used with no `allowDangerousEmailAccountLinking` setting, and the `User` schema was not in the diff. The default is safe. | Keep the default. Confirm the schema defaults `role` to `USER`, and that no sign-in path can create an ADMIN. |
| 3 | Medium | A07 | `src/auth.ts:13` | `PrismaAdapter(getDb() as unknown as Parameters<typeof PrismaAdapter>[0])` is a double cast that bypasses type checking. | Add an integration test for the adapter's create-user and create-session flow against the real DB, so a mismatch fails in CI. |
| 4 | Low | A03 | `src/lib/auth/route-protection.ts:33-35` | `safeCallbackUrl` returns the original `value`. It checks the decoded form only once, so double-encoded input such as `/%252F%252Fevil` passes. Today this is probably harmless, because Auth.js decodes only once and the result is a same-origin path. | Rebuild the target from `new URL(value, "http://x")` and require that the origin is unchanged. Add double-encoding and control-character (`/\t/evil`) tests. |
| 5 | Low | A07 | `src/lib/auth/route-protection.ts:2,4` | The proxy trusts any cookie named `authjs.session-token`, with no signature check. A forged cookie only gets past the redirect, and the server guards still deny the request. This matches the documented design. | None required. Make sure every protected page calls a guard, because the proxy matcher covers only `/wallet`, `/optimizer` and `/admin`. |
| 6 | Low | A05 | `package.json` | `next-auth@5.0.0-beta.32` is a pre-release. Versions are exact-pinned, as required. | Justify the beta in the PR. Run `npm audit --audit-level=high` and attach the result. |
| 7 | Info | A05 | `next.config.ts` | The config enables `experimental.authInterrupts`, which is an experimental feature. No security headers are configured. | Consider adding CSP, `X-Frame-Options` and `Referrer-Policy` later. |

### Per-category result
- A01 Access control / IDOR: Finding #1. `authorize()` reads the role from the DB on every call, `assertOwner()` denies admins access to other users' wallets, and the tests cover anonymous, USER-on-admin, demoted-admin and cross-user cases. No protected data routes appear in this diff.
- A03 Injection / validation: Finding #4. There is no raw SQL, `eval` or `child_process`. The only user input is `callbackUrl`, and `safeCallbackUrl` handles the open-redirect cases it tests for.
- A04 Sensitive data (PAN/CVV/bank/SSN): No findings. The sign-in copy says no card numbers are requested, and no such fields appear.
- A05 Misconfiguration / secrets / workflow permissions: Findings #6 and #7. The diff contains no secret values. `AUTH_SECRET`, `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` are referenced by name only, in a comment. `.gitignore` ignores `.env` and `.env.*` and keeps `!.env.example`. A repo grep for secret patterns hit only `.claude/agents/security-reviewer.md` and `docs/project3/MASTER_PLAN.md`. I did not open those two files, so I can't say whether they hold placeholders or real values. The diff includes no workflow changes.
- A06 Dependencies pinned & audited: `@auth/prisma-adapter@2.11.3` and `next-auth@5.0.0-beta.32` are both exact-pinned. `package-lock.json` was excluded from the diff. `npm audit` was not run.
- XSS: No findings. The diff has no `dangerouslySetInnerHTML` and no `innerHTML` assignment. Rendered content is static JSX.
- Other: The sign-in server action calls `signIn` with a validated `redirectTo`. The Auth.js default CSRF protection and cookie settings are kept, and I saw no overrides.

### Not verified
- `npm audit` was not run, because this agent is read-only. I did not check the lockfile.
- I could not confirm that `.env.example` is the only tracked env file. I did not run `git ls-files` or inspect the lockfile.
- I did not see the Prisma schema or migration. That means I could not check the `User.role` default, the Auth.js adapter models, or the `Session` and `Account` tables.
- I did not see the CI gitleaks result.
- I could not run the tests, including the new integration tests.
- I did not review the two grep hits for secret patterns.

### Verdict
Approve from a security standpoint, with Medium findings #1 to #3 recommended before merge. I found no Critical or High issues.
