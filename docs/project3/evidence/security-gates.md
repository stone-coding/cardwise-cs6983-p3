# Security gates (#16)

## All security gates in CardWise

| # | Gate | Where | When it runs | Status |
|---|---|---|---|---|
| 1 | **Gitleaks pre-commit** | `.githooks/pre-commit` + `.gitleaks.toml` | Every local `git commit` | Implemented on `feat/16-gitleaks`; blocking demo below |
| 2 | **Gitleaks CI** | `gitleaks` job in `.github/workflows/ci.yml` | Every PR and every push to `main` | Implemented; CI run link pending push |
| 3 | **npm audit CI** | `audit` job in `.github/workflows/ci.yml` (`npm audit --audit-level=high`) | Every PR and every push to `main` | Implemented on `feat/15-ci-pipeline` (see `ci.md`) |
| 4 | **`security-reviewer` sub-agent** | `.claude/agents/security-reviewer.md` (#13) | On every PR diff before human review | Defined on `feat/13-security-reviewer` |
| 5 | **DoD §3 security criteria** | `docs/project3/DEFINITION_OF_DONE.md` §3 | PR checklist for every issue | In place |
| 6 | **OWASP rules for Claude** | `CLAUDE.md` → "Security considerations (OWASP-aligned)" | Loaded into every Claude Code session | In place |

Related controls: `.gitignore` ignores `.env` and `.env.*` (only `.env.example` is tracked). `.claude/settings.json` denies Claude reads of `.env*`. CI runs with `permissions: contents: read`, and every action is pinned to a SHA.

## Setup (each developer, once per clone)

1. Install the gitleaks CLI: `brew install gitleaks` on macOS. For other OSes, see https://github.com/gitleaks/gitleaks#installing.
2. Run `npm install` or `npm ci`. The `prepare` script runs `git config core.hooksPath .githooks`.
   - Manual alternative: `git config core.hooksPath .githooks`.
   - Verify: `git config --get core.hooksPath` prints `.githooks`.
   - `core.hooksPath` is repository config, so it is shared by every worktree of the clone. A worktree whose branch has no `.githooks/` folder simply has no pre-commit hook.
   - Outside a git checkout (for example a deploy build), `prepare` prints a notice instead of failing.
3. If gitleaks is not installed, the hook **fails the commit** with install instructions instead of skipping silently. Real output (hook run with a PATH that lacks gitleaks):

```text
pre-commit: gitleaks is not installed, so the secret scan cannot run.
  Install it:  brew install gitleaks   (macOS)
  Other OSes:  https://github.com/gitleaks/gitleaks#installing
Commit aborted. Do not bypass with --no-verify.
hook exit=1
```

Bypassing with `git commit --no-verify` is possible locally, which is why the CI job (gate 2) exists.

## Configuration

`.gitleaks.toml` extends the built-in default ruleset (`[extend] useDefault = true`) with **no allowlist**. A scan of all 37 commits reachable from `feat/16-gitleaks` finds nothing to exempt. An earlier scan of all local refs, run before the demo branch existed, also reported "51 commits scanned ... no leaks found". After the demo, an all-refs scan flags only the deliberate FAKE value on `demo/16-gitleaks-block`:

```text
$ gitleaks git --no-banner --redact --log-opts="HEAD" .
9:21AM INF 37 commits scanned.
9:21AM INF scanned ~712515 bytes (712.52 KB) in 77.3ms
9:21AM INF no leaks found

$ gitleaks git --no-banner --redact -v .   # default scans all local refs, including the demo branch
Finding:     const api_key = "REDACTED"
Secret:      REDACTED
RuleID:      generic-api-key
Entropy:     5.028639
File:        src/lib/gitleaks-demo.ts
Line:        5
Commit:      ff89741859118994d663098ccb45272a887b2d2b
Author:      stone-coding
Fingerprint: ff89741859118994d663098ccb45272a887b2d2b:src/lib/gitleaks-demo.ts:generic-api-key:5

9:21AM INF 62 commits scanned.
9:21AM INF scanned ~938521 bytes (938.52 KB) in 111ms
9:21AM WRN leaks found: 1
```

Allowlist policy: add an entry only for a confirmed false positive, scoped to one path or regex and justified in a comment and in the PR.

## Local tool version

```text
$ gitleaks version
8.30.1
```

Installed with `brew install gitleaks` on 2026-12-06.

## Local block demo (real output)

Done in a scratch worktree `cardwise_2-wt/demo-16`, branch `demo/16-gitleaks-block` (based on `feat/16-gitleaks`), with the hook active (`core.hooksPath=.githooks`).

1. Created `src/lib/gitleaks-demo.ts`. It has a comment labelling the value **FAKE**, and one line of the form `const api_key = "cw_<32 random-looking chars>";`. The value is invented and is not a credential. It is not repeated here, so this evidence file does not itself trip the scanner.
   - A first attempt used a value that contained `fake`. Gitleaks' `generic-api-key` rule ignores values that contain stopwords such as `fake` or `demo`, so `gitleaks dir` reported "no leaks found". The final value leaves those words out of the string. The FAKE label is in the comment.
2. `git add src/lib/gitleaks-demo.ts && git commit -m "test(security): stage fake secret to demo gitleaks block (#16)"`. Output, colour codes stripped (gitleaks redacts the value):

```text
Finding:     const api_key = "REDACTED"
Secret:      REDACTED
RuleID:      generic-api-key
Entropy:     5.028639
File:        src/lib/gitleaks-demo.ts
Line:        5
Fingerprint: src/lib/gitleaks-demo.ts:generic-api-key:5

9:20AM INF 0 commits scanned.
9:20AM INF scanned ~411 bytes (411 bytes) in 24.3ms
9:20AM WRN leaks found: 1

pre-commit: gitleaks found a potential secret in the staged changes. Commit blocked.
  Remove the secret (use .env, which is gitignored) and re-stage.
  If it is a confirmed false positive, discuss an allowlist entry in .gitleaks.toml in the PR.
git commit exit=1
```

The commit was **blocked** (exit 1). `git log` still showed `3c5f774` as HEAD, and the file stayed staged.

3. To demo the CI gate, the same change was then committed on the demo branch only with `--no-verify`, as commit `ff89741`. A local scan of that branch's range reproduces what the CI job does:

```text
$ gitleaks git --no-banner --redact --log-opts="feat/16-gitleaks..HEAD" .
9:20AM INF 1 commits scanned.
9:20AM INF scanned ~411 bytes (411 bytes) in 30.3ms
9:20AM WRN leaks found: 1
```

## CI job

The `gitleaks` job in `.github/workflows/ci.yml`:
- `actions/checkout` (SHA-pinned v7.0.1) with `fetch-depth: 0` and `persist-credentials: false`.
- Downloads the official `gitleaks_8.30.1_linux_x64.tar.gz` release and checks it with `sha256sum --check` against `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb`. That value comes from the release's `gitleaks_8.30.1_checksums.txt`, and the downloaded tarball was re-hashed locally to confirm it. No third-party action is used.
- Scans `--log-opts=<range>` with `--redact -v`:
  - `pull_request`: `base.sha..head.sha`
  - `push`: `before..sha`; a new branch (all-zero `before`) or a `before` missing from the clone (e.g. after a force-push, checked with `git cat-file -e`) scans all reachable history. The fallback was added in `0e9bedb` after the security-reviewer smoke run (#13) flagged it.
- Event values reach the script through `env:`, never through inline `${{ }}` in `run:`. Permissions are the workflow-level `contents: read`.

## Pending (needs the lead to push)

> - Green `gitleaks` job on the `feat/16-gitleaks` PR: _link TBD_
> - Red `gitleaks` job on the `demo/16-gitleaks-block` PR (commit `ff89741`): _link TBD_. **Never merge that branch.** Delete it after the screenshot or link is captured.
