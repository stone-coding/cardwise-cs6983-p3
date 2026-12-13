# Custom skills (#8, #9)

## `/add-feature` (#8, lead: Haomiao)

File: [`.claude/skills/add-feature/SKILL.md`](../../../.claude/skills/add-feature/SKILL.md).

- Invoked as `/add-feature <issue# | description>`.
- `disable-model-invocation: true`: the skill creates commits, so only a typed command starts it.
- It takes one issue through preflight → GitHub MCP intake → whole-issue-or-slice decision → Explore → security → Plan → branch from `origin/main` → RED → GREEN → REFACTOR (one commit each, logs saved) → verify → review → PR-ready summary.
- It never pushes, merges, or writes to GitHub without approval.

| Version | Commit | Used on | Result |
|---|---|---|---|
| v1 | `1e7aebb` | #4 wallet-service slice | `8761956` RED → `637bbf8` GREEN → `661226c` REFACTOR; 119/119 tests |
| v2 | `88e374f` | #21 Annual Fee Analyzer slice | `6c881ed` RED → `85b1905` GREEN → `9b86e2f` REFACTOR; 126/126 tests |

### Why v2 (observed in the v1 run on #4)

| Observed in v1 run | v2 change |
|---|---|
| The branch was created from the checked-out skill branch, so `feat/4-wallet-service` also carries `1e7aebb` and `351ce95` | Branch from `origin/main`; Step 11 checks `git log origin/main..HEAD` |
| The summary said `Closes #4` although 2 of 5 issue ACs depend on #2/#3 | Slice table of every AC; slices use `Refs #N` |
| RED on a new module reported "no tests"; v1's "right reason" rule was ambiguous | Explicit new-module RED rule: verify the path, record the declared count |
| Test output was saved only on Claude's initiative | `red.txt`, `green.txt`, `refactor.txt`, `verify.txt` are required |
| `npm run lint` ran and failed with `Missing script` | Preflight reads `package.json` scripts; missing ones are reported "not configured" |
| The issue-read method was unspecified | GitHub MCP `issue_read` first, `gh` as fallback |
| A shell `grep --include=*.ts` failed in zsh | Use the Glob/Grep tools |

### Remaining limitations seen in the v2 run on #21 (candidates for v3)
- `git switch -c … origin/main` set upstream tracking to `origin/main` (fixed manually with `git branch --unset-upstream`). Use `--no-track`.
- The skill file is missing on branches cut from `main` until #8 merges.
- The declared-test count counts `it`/`it.each` blocks, not executed cases.
- There is no rule yet for refactors that touch shared modules. The #21 run exported `rewardCentsFor`/`isSpendCategory` from the HW4 optimizer.

### Team usage
- Haomiao: #4 (v1) and #21 (v2), 2026-12-02.
- Togzhan: pending. The P3 rubric expects both partners to use the skills.

## `/review-pr` (#9, lead: Togzhan)
Not started.
