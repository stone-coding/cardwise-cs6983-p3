# security-reviewer run on the #2 diff (2026-12-06, headless, feat-13 worktree)

Command: `claude -p --allowedTools "Bash(git diff:*)" Agent Read Grep Glob -- "Run: git diff origin/main...origin/feat/2-prisma-postgres -- . :!package-lock.json :!docs/** :!src/generated/** and then delegate to the security-reviewer subagent ..."`

Report as returned (the first line is the orchestrating session's status line):

The security-reviewer subagent is still running. I'll output its report verbatim once it finishes.

## Security review: provided diff, PR for issue #2 (about 20 files reviewed from the pasted diff)

I reviewed the pasted diff only. The local worktree is on `feat/13-security-reviewer`, not the issue #2 branch. My repo-wide grep for `postgres://` and `postgresql://` found nothing in `vitest.integration.config.ts` or `CLAUDE.md`, so the PR files are not on disk. Several parts of the diff are abbreviated, including the migration SQL, `schema.prisma` and the test file. I could not read those parts, so my conclusions about them are limited.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Medium | A03 / A04 (defense in depth) | `prisma/migrations/20261206171205_init/migration.sql` (`BonusTracker`, `CardRewardRate`, `CardProduct`) | The diff notes "No CHECK constraints on cents/basis points". `targetSpendCents`, `spentCents`, `rateBasisPoints` and `annualFeeCents` are plain `INTEGER`, so the database accepts negative or zero values. | Add a follow-up migration with CHECKs: `targetSpendCents > 0 AND <= 100000000`, `spentCents >= 0`, `rateBasisPoints >= 0`, `annualFeeCents >= 0`. The server-side validators in later issues stay the primary control. |
| 2 | Low | A02 / A04 | Migration SQL, `Account` table | `refresh_token`, `access_token` and `id_token` are plain `TEXT`, per the diff note "Account tokens stored as plain TEXT". | Before Auth.js lands, decide whether to persist OAuth tokens at all. If not, omit the columns or don't persist them. If so, encrypt them at rest and keep them out of logs. |
| 3 | Low | A05 | `vitest.integration.config.ts` (default `testDatabaseUrl`), `CLAUDE.md` Docker snippet | A literal local Postgres URL with a throwaway user and password is the fallback value. `CLAUDE.md` has a matching `POSTGRES_PASSWORD`. Both point at localhost:5433 and look like fake dev placeholders, so I count them as non-secrets. Values withheld. | Prefer requiring `TEST_DATABASE_URL`, or add a gitleaks allowlist entry for this file so CI or pre-commit doesn't flag it. |
| 4 | Low | A05 | `src/test/integration-global-setup.ts` | The guard only checks `new URL(url).pathname.endsWith("_test")`. It does not check the host. A remote database named `*_test` passes, and `prisma migrate deploy` then runs against it. | Also require a local host (localhost or 127.0.0.1), or require an explicit opt-in env var for non-local hosts. |
| 5 | Low | A05 | `prisma/seed.ts` | Seeding runs against whatever `DATABASE_URL` is set, with no environment guard. It upserts and replaces rates for the 10 catalog cards, which could overwrite admin catalog edits in a shared database. | Add a guard or confirmation for non-local URLs, or document seed as dev-only. |
| 6 | Info | A05 | `prisma.config.ts` | `process.loadEnvFile(".env")` runs only when `DATABASE_URL` is unset, and only reads `.env` locally. This is fine. I did not open any `.env` file. `.gitignore` still ignores `.env` and `.env.*` and allows `!.env.example`. The worktree has no `.env.example`, so I could not confirm that `DATABASE_URL` is documented by name there. | Confirm `.env.example` lists `DATABASE_URL` and `TEST_DATABASE_URL` as placeholders. |
| 7 | Info | A06 | `package.json` | All new dependencies are exact-pinned. The `overrides` entry for `effect` is pinned. A grep for `^` or `~` version specifiers found none. `postinstall: prisma generate` runs on every install. This is fine, but note it for CI and Vercel. | The PR should justify `@prisma/*`, `pg`, `tsx` and the `effect` override, and attach `npm audit --audit-level=high` output. |

### Per-category result
- **A01 Access control / IDOR:** No findings. The diff adds no routes, server actions or pages. `getCatalogCards` reads only the public catalog, so it needs no user scoping. The schema scopes `WalletCard` and `BonusTracker` by `userId` with cascade deletes, and `WalletCard` is keyed `(userId, cardProductId)`. The `requireUser`, `requireAdmin` and IDOR tests must come with the later wallet, tracker and admin issues. The seed and catalog write paths are not exposed to HTTP.
- **A03 Injection / validation:** Finding #1. All data access goes through Prisma's parameterized client. The only raw SQL is the `information_schema` `$queryRaw` tagged templates in the test, and the diff summary says they use no interpolation. `execFileSync` in global setup uses fixed arguments, with no user input. I saw no `eval`, `$queryRawUnsafe` or `child_process` with user input. The `category as SpendCategory` cast in `ratesToRows` only receives static seed data.
- **A04 Sensitive data (PAN/CVV/bank/SSN):** No findings in the schema as described. The tables hold card-product metadata only, and the integration test asserts there are no forbidden columns (cardnumber, pan, cvv, ssn, accountnumber, routingnumber). Finding #2 covers the OAuth token columns, which are not PAN or bank data.
- **A05 Misconfiguration / secrets / workflow permissions:** Findings #3, #4, #5 and #6. I saw no real secrets. `src/generated/` is correctly gitignored. The diff changes no workflows, so I checked no `permissions:` or action pinning.
- **A06 Dependencies pinned & audited:** Finding #7. Versions are exact. I did not verify that `package-lock.json` is consistent.
- **XSS:** No findings. The diff contains no `dangerouslySetInnerHTML` and no UI changes. `welcomeBonus` and `benefits` strings are catalog data and must be rendered through React escaping when they reach the UI.
- **Other:** No findings. `getDb` caches the client on `globalThis`, which is fine. It throws if `DATABASE_URL` is missing and does not log the URL.

### Not verified
- The diff was abbreviated, and the PR branch is not checked out here. I did not read `schema.prisma`, the full migration SQL or `catalog.int.test.ts`. Everything above comes from the pasted summary.
- I did not run `npm audit`, gitleaks or CI.
- I did not check `package-lock.json` consistency, and I did not check that the pinned versions are appropriate.
- I did not open any `.env*` file, as required.
- The `.env.example` contents are unconfirmed.

### Verdict
Approve from a security standpoint. No Critical or High findings. Findings #1, #3 and #4 are worth fixing or justifying in the PR, and #1 and #2 should be tracked before wallet, tracker and auth work lands.
