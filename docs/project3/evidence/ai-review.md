# AI PR review CI stage evidence (#25)

## Workflow
- **File:** `.github/workflows/ai-review.yml`. It runs on every same-repository, non-draft pull request (opened, synchronize, reopened, ready_for_review).
- **Action:** `anthropics/claude-code-action` pinned to the commit SHA of **v1.0.298** (`bbf0250c…`). The SHA was resolved with `gh api repos/anthropics/claude-code-action/tags` on 2026-12-13.
- **Review standard:** the same checklist as the local `security-reviewer` sub-agent (`.claude/agents/security-reviewer.md`), plus `CLAUDE.md` and DoD §2–§3. Claude posts **one** summary comment with severity, `file:line` and a fix. It is advisory only: it never approves, requests changes, pushes or edits.
- **Least privilege:** `contents: read`, `pull-requests: write`. No `id-token`, and checkout uses `persist-credentials: false`. Tools are limited to read and search plus `git diff/log`, `gh pr diff/view/comment`.
- **Secrets:** the key comes only from the `ANTHROPIC_API_KEY` repository secret. **Forks** never run the job. If the secret is **missing**, the job passes with a warning and doesn't fail, so CI stays green until the key exists.

## Human action required
1. Repository **Settings → Secrets and variables → Actions → New repository secret** named `ANTHROPIC_API_KEY`. The value is entered by the owner and never by Claude.
2. Re-run the `AI PR review` workflow on any open PR, and link the resulting comment below.

## Results
- Run with the secret set: _link the PR comment and the workflow run here._
