# Sub-agents (#13)

## `security-reviewer`

**File:** `.claude/agents/security-reviewer.md` on branch `feat/13-security-reviewer`, based on `origin/main`.

**What it does.** It reviews a PR or branch diff for the OWASP Top 10 risks that matter to CardWise and returns a findings report. Its standard is the project's own rules: the "Security considerations (OWASP-aligned)" section of `CLAUDE.md`, `docs/project3/DEFINITION_OF_DONE.md` §3, and the MVP_SCOPE constraints. It checks:

| Category | CardWise-specific checks |
|---|---|
| A01 Access control / IDOR | `requireUser()` / `requireAdmin()` on the server in every protected route, action and page; wallet and tracker queries scoped by the session user id; ownership checks on update and delete; admin-only catalog mutations; IDOR and non-admin denial tests |
| A03 Injection / validation | Server-side type, bound and allowlist validation (amount pattern, ≤ $1,000,000, integer cents, catalog allowlists); no `$queryRawUnsafe`, string-built raw SQL, `eval` or `child_process` on user input |
| A04 Sensitive data | No PAN, CVV, expiry, bank credentials or SSN in forms, schema, logs or fixtures; wallets hold card-product IDs only |
| A05 Misconfiguration / secrets | No secrets in code, docs or `.mcp.json`; only `.env.example` tracked; workflows least-privilege, SHA-pinned, no `pull_request_target` checkout, no `${{ github.event.* }}` in `run:` |
| A06 Components | Exact-pinned dependencies, consistent lockfile, justification for each new dependency, `npm audit` evidence |
| XSS | No `dangerouslySetInnerHTML`, `innerHTML` or data-built `javascript:` URLs |

**When to use it.** On every PR diff before human review, as DoD §3 requires. Also use it whenever a change touches auth, ownership, admin catalog edits, server actions or routes, Prisma, inputs, env or secrets, dependencies or workflows. The `description` frontmatter says this, so Claude Code can delegate to it automatically. Invoke it explicitly with "Use the security-reviewer subagent on `git diff main...HEAD`".

**Output.** A findings table (severity, category, file:line, evidence, fix) or an explicit "No findings.", plus a per-category result in which each category is either "No findings" or lists finding numbers, a "Not verified" section, and a one-line verdict.

**Safety constraints.**
- `tools: Read, Grep, Glob` only. **Bash is intentionally omitted.** A subagent's `tools` field takes tool names, and restricting Bash to specific commands is done with permission rules in settings, not per agent. Read-only tools therefore guarantee the agent cannot modify files, commit, push, merge or post to GitHub. The **calling session** obtains the diff with `git diff` or `gh pr diff`, which `.claude/settings.json` already allowlists as read-only, and passes it in.
- The prompt forbids modifying anything, forbids opening `.env*`, and requires secrets to be reported **by location and type only**, never by value.

## Smoke run (real output)

This run checks that the agent loads and follows its format. It is **not** the PR review evidence. Run on 2026-12-06 in the `feat-13` worktree with Claude Code 2.1.337, headless:

```bash
claude -p --output-format stream-json --verbose --max-turns 20 \
  --allowedTools "Bash(git diff:*)" "Agent" "Read" "Grep" "Glob" -- \
  'Run: git diff origin/main...feat/16-gitleaks -- . ":!package-lock.json" ":!docs/**" ":!src/**" and then delegate to the security-reviewer subagent (Agent tool, subagent_type "security-reviewer"), passing it the full diff text and saying the change set is branch feat/16-gitleaks (CI pipeline + gitleaks). Output the subagent report verbatim and nothing else.'
```

Tool calls from the stream:
- The main session ran `git diff` (Bash).
- The main session called `Agent` with `subagent_type: "security-reviewer"`.
- The subagent used only `Grep` on `.gitignore` and `Glob` on `.github/workflows/*`. It made no Bash call and wrote nothing.

The report, verbatim (worktree path shortened to `<feat-13>`):

## Security review: feat/16-gitleaks (provided diff, 13 files reviewed)

I reviewed the pasted diff. The worktree is on `feat/13-security-reviewer`, so the `feat/16-gitleaks` files are not on disk. The only file I read from disk was `<feat-13>/.gitignore`. Nothing in the diff touches app, auth or data-access code, so A01, A03 and A04 have no surface here.

### Findings
| # | Severity | Category | File:line | Evidence | Fix |
|---|----------|----------|-----------|----------|-----|
| 1 | Low | A05 | `.github/workflows/ci.yml` (gitleaks job, "Scan commits" step) | On a `push` event, `range="${PUSH_BEFORE_SHA}..${PUSH_SHA}"` is used whenever `github.event.before` is non-zero. After a force-push to `main`, that SHA can be missing from the checkout and the step fails. A failure blocks the run, so the secret scan does not silently pass. | Optional: fall back to scanning `$PUSH_SHA` when `git cat-file -e "$PUSH_BEFORE_SHA"` fails. |
| 2 | Low | A05 | `.githooks/pre-commit`, `package.json` `prepare` | Local enforcement depends on `core.hooksPath` being set and on `gitleaks` being installed. The hook correctly fails closed when gitleaks is missing, but `--no-verify` or a skipped `npm install` bypasses it. | Keep the CI gitleaks job as the real gate. Make `gitleaks` a required status check in branch protection. |
| 3 | Info | A06 | `package.json` devDependencies | New dev dependencies: `@vitest/coverage-v8`, `eslint`, `eslint-config-next`, `prettier`. All are exact-pinned with no `^` or `~`. | Justify each one in the PR text (DoD §3). Confirm that `package-lock.json` changed consistently. |
| 4 | Info | A05 | `.github/workflows/ci.yml` (test job) | The `coverage/` artifact is uploaded for 14 days. It holds source paths and coverage data only, with no secrets. On a public repo it is downloadable. | No action needed. Do not add env dumps or `.env` files to the artifact path. |
| 5 | Info | A06 | `.github/workflows/ci.yml` (audit job) | `npm audit --audit-level=high` runs against the live advisory database, so a new advisory can turn the build red on an unrelated PR. | This is the intended behaviour. Document the triage process. |

### Per-category result
- A01 Access control / IDOR: No findings. The diff has no routes, actions or queries.
- A03 Injection / validation: No findings. I found no raw SQL, `eval` or `child_process`. In the workflow, every `github.event.*` value is passed through `env:` and none is interpolated into `run:`. The SHA range is only used quoted, as a shell variable.
- A04 Sensitive data: No findings. The diff has no PAN, CVV, SSN or bank fields and no 13–19 digit literals.
- A05 Misconfiguration / secrets / workflow permissions: Findings #1, #2, #4.
  - **Secrets:** I found no secrets in the diff. The 64-hex value in `GITLEAKS_SHA256` is a public release checksum, not a credential.
  - **Permissions and triggers:** top-level `permissions: contents: read` applies to all jobs, and no job escalates it. The triggers are `pull_request` and `push` to `main`, with no `pull_request_target`.
  - **Pinning and credentials:** all four actions are pinned to full 40-character commit SHAs. Every checkout uses `persist-credentials: false`.
  - **Gitleaks install:** the gitleaks tarball is downloaded from a pinned release and checked with `sha256sum --check --strict` before it is extracted.
  - **Scanning:** `--redact` is used in both CI and the hook. `.gitleaks.toml` extends the default ruleset with no allowlist.
  - **Ignore rules:** `.gitignore` lines 1–3 are `.env`, `.env.*` and `!.env.example`, so only the example file can be tracked.
  - **`.mcp.json`:** the only change is a trailing newline. The change shows no content.
- A06 Dependencies pinned & audited: Finding #3. Versions are pinned, and CI runs `npm audit --audit-level=high` as a required-style gate. I could not run it myself.
- XSS: No findings. The diff has no UI code.
- Other: No findings. The `prepare` script only writes local git config and falls back harmlessly outside a git checkout. It also runs during `npm ci` in CI, where it is harmless.

### Not verified
- `src/**`, `docs/**` and `package-lock.json` were excluded from the diff, so I did not review them. That includes the lockfile's consistency and any `src/` changes.
- I did not run `npm audit`, gitleaks, lint or tests, and I did not see any CI results.
- I cannot confirm that the commit SHAs behind the action pins (`v7.0.1`, `v7.2.0`, `v7.0.2`) match their version comments. I also cannot confirm that gitleaks 8.30.1 and Node 22.23.2 exist, or that the pinned checksum is correct.
- The claim in `.gitleaks.toml` that a full-history scan was clean is not independently confirmed.
- I cannot see branch protection settings, so I do not know whether these jobs are required checks.
- I did not view the full `.mcp.json`, so I could not confirm the token comes from an env var.

### Verdict
Approve from a security standpoint. The findings are Low or Info hygiene items, and none blocks the merge.

**Follow-up.** Finding #1 was valid. The gitleaks push-range fallback was fixed on `feat/16-gitleaks` in commit `0e9bedb`.

## Runs on real PRs

> **Pending: the lead will link these.** Each Project 3 PR should link its `security-reviewer` output in the PR description (DoD §3), for example as a PR comment pasted by the author.
> - PR #_TBD_ (`feat/15-ci-pipeline`): _link TBD_
> - PR #_TBD_ (`feat/16-gitleaks`): _link TBD_
> - PR #_TBD_ (`feat/2-prisma-postgres`, Track A, first PR with A01/IDOR surface): _link TBD_
