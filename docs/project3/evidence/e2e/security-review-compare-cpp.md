# Security review: `test/24-e2e-compare-cpp` vs `main`

- **Reviewer:** `security-reviewer` sub-agent (`.claude/agents/security-reviewer.md`, read-only), run from Claude Code (Claude Opus 5.5) on 2026-12-15.
- **Diff reviewed:** `main...e87c798` (6 files: `e2e/compare-cpp.spec.ts`, `e2e/fixtures.ts`, `e2e/global-setup.ts`, `src/test/integration-global-setup.ts`, `docs/project3/evidence/e2e.md`, `docs/project3/evidence/e2e/03-local-run-compare-cpp.txt`).
- The report below is verbatim. The triage is in [`../e2e.md`](../e2e.md#security-review-compare-cpp).

---

## Security review: branch `test/24-e2e-compare-cpp` vs `main` (6 files reviewed)

There are no High or Medium findings, and no app code changed on this branch.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Low | A05 | docs/project3/evidence/e2e.md:42; docs/project3/evidence/e2e/03-local-run-compare-cpp.txt:2 | A Postgres connection string with a password, written into the docs (value withheld). It is the throwaway local test value that is already in `e2e/env.ts:11` and `.github/workflows/ci.yml:97,140`, so the leak itself is not a risk. But DoD §3 A05 says env vars are "documented by name only". This branch also shows the same credential being used on a native Windows Postgres on port 5432, not just a throwaway container. If that server's `cardwise` role is ever reused for anything other than `_test` databases, the docs now publish its password. | Replace the value with the variable name and a description, for example `E2E_DATABASE_URL=<local *_test URL> npm run test:e2e`, in both files. In the raw `.txt` you can redact just the command header line and still keep the evidence honest. Confirm that the local native Postgres `cardwise` role only has access to `_test` databases. |
| 2 | Info | A03 (command execution) | e2e/global-setup.ts:14-16; src/test/integration-global-setup.ts:15-19 | `execFileSync("npx", [...], { ..., shell: process.platform === "win32" })` | Not exploitable. Every argument is a fixed literal, and `DATABASE_URL` goes through `env`, not onto the command line, so no external data reaches `cmd.exe` (this also avoids the BatBadBut/CVE-2024-27980 class). Keep it that way: never add a dynamic argument here. Note that on Node 24+, passing `args` together with `shell: true` triggers deprecation DEP0190. The project uses Node 22, so this is only a future concern. |
| 3 | Info | A05 (defense in depth) | e2e/fixtures.ts:22 | `new Pool({ connectionString: E2E_DATABASE_URL, max: 2 })`. The fixture writes and deletes `User`/`Session` rows without calling `assertSafeTestDatabaseUrl` itself. It relies on global setup having already done that. | This predates the branch, and global setup does run first. Optionally call `assertSafeTestDatabaseUrl(E2E_DATABASE_URL)` in the `db` fixture too, so a config change that skips global setup can't point these writes at a non-test DB. |

### Per-category result
- **A01 Access control / IDOR:** No findings. The new spec adds anonymous-redirect tests for `/compare` and `/cpp` (e2e/compare-cpp.spec.ts:10-13, 87-90). The fixture creates real Auth.js DB sessions through the normal lookup, with no test-only bypass route. Its token comes from `randomBytes(32)` and the session expires after 1 hour. `timezone('UTC', now())` (fixtures.ts:35,42) does not make sessions last longer than intended. It fixes sessions that were already expired on a non-UTC server. Cleanup (fixtures.ts:57) is parameterized and limited to the user ids this fixture created. Both modules are stateless calculators/catalog views, so there are no per-user rows to test for IDOR.
- **A03 Injection / validation:** No findings (#2 is informational). All SQL in fixtures.ts uses `$n` parameters. The `npx` calls with `shell` pass only fixed arguments. The spec also tests server/UI rejection of non-numeric input (`abc`) on `/cpp`.
- **A04 Sensitive data (PAN/CVV/bank/SSN):** No findings. Searching `e2e/` for PAN/CVV/SSN/routing/account fields, 13-19 digit literals and `innerHTML` turned up nothing. The fixtures use `*@test.invalid` emails and card-product IDs only.
- **A05 Misconfiguration / secrets / workflow permissions:** Finding #1 (Low), #3 (Info). There are no real secrets. `AUTH_SECRET` is generated randomly or read from env (env.ts:17), and the OAuth values are `e2e-placeholder`. `.gitleaks.toml` uses the default rules with no allowlist. No workflow files changed on this branch.
- **A06 Dependencies pinned & audited:** Not applicable. Neither `package.json` nor `package-lock.json` is in the diff.
- **XSS:** No findings. No `dangerouslySetInnerHTML` or `innerHTML` in the changed files. `page.evaluate` in the spec only reads layout metrics.
- **Other:** None. The evidence text file's environment details (Windows 10, Postgres TimeZone `America/Los_Angeles`) are not sensitive.

### Not verified
- I could not run `npm audit` or gitleaks (I'm a read-only agent). I could not see CI results for this branch, including the `e2e` job, and e2e.md:43 still has the CI URL placeholder.
- I did not check whether the developer's native Postgres `cardwise` role can reach any non-`_test` database (finding #1).
- I did not re-review the app code behind `/compare` and `/cpp` because it is unchanged on this branch. I relied on the earlier reviews from #5 and #6.

### Verdict
Approve from a security standpoint. Finding #1 is optional hygiene: describe the env var by name only in the two evidence files.
