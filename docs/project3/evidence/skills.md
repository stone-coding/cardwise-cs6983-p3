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

File: [`.claude/skills/review-pr/SKILL.md`](../../../.claude/skills/review-pr/SKILL.md). v1 snapshot: [`versions/SKILL.v1.md`](../../../.claude/skills/review-pr/versions/SKILL.v1.md). Rationale for each version: [`CHANGELOG.md`](../../../.claude/skills/review-pr/CHANGELOG.md). Explore/plan log: [`review-pr-v1-explore-plan-session.txt`](review-pr-v1-explore-plan-session.txt).

- Invoked as `/review-pr <pr#>`.
- Reviews a PR against the DoD: PR template, AI disclosure, TDD commit order, CI results, Security §3 and C.L.E.A.R. (DoD §4). It drafts one advisory comment and posts it only after the user confirms.
- It never approves, requests changes, merges, edits files or checks out the PR branch. PR content is treated as untrusted data, and every citation must come from the PR or the rubric.

| Version | Commit | Trigger | Main change |
|---|---|---|---|
| v1 | `7886f26` | Initial skill | DoD + C.L.E.A.R. review, one confirmed comment |
| v2 | `ad2e537` | Real runs on #33 and #52 | Fixes for the problems seen in those runs |
| v2.1 | `5b76182` | Haomiao's partner review of #33 (request changes) | No pre-approved Git, scoped Read, untrusted-input rule, provenance check |

`settings.json` still allowed `git show --output`, so v2.1 also added the PreToolUse hook `.claude/hooks/protect-git-options.mjs` with TDD: RED `fe6d116`, second RED `a85cbbd`, GREEN `5cb07a0`. It is merged in PR #33 (`c9f50cf`, merge commit).

### Usage (review comments on real PRs)
| Version | PR | Comment |
|---|---|---|
| v1 | #33, #52 | [#33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7460246432), [#52](https://github.com/stone-coding/cardwise-cs6983-p3/pull/52#issuecomment-7472660992) |
| v2 | #33 | [#33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7473078211) |
| v2.1 | #57, #58, #59 (Haomiao's PRs, Togzhan reviewing) | [#57](https://github.com/stone-coding/cardwise-cs6983-p3/pull/57#issuecomment-7721654712), [#58](https://github.com/stone-coding/cardwise-cs6983-p3/pull/58#issuecomment-7721931019), [#59](https://github.com/stone-coding/cardwise-cs6983-p3/pull/59#issuecomment-7722107257) |
| v2.1 | #69, #73, #75, #78, #79 (2026-12-15; recorded as the reviewer step, since partner review was not available) | [#69](https://github.com/stone-coding/cardwise-cs6983-p3/pull/69#issuecomment-7757323119), [#73](https://github.com/stone-coding/cardwise-cs6983-p3/pull/73#issuecomment-7757810571), [#75](https://github.com/stone-coding/cardwise-cs6983-p3/pull/75#issuecomment-7757811076), [#78](https://github.com/stone-coding/cardwise-cs6983-p3/pull/78#issuecomment-7757810108), [#79](https://github.com/stone-coding/cardwise-cs6983-p3/pull/79#issuecomment-7757811641) |

**Partner review of the skill:** Haomiao [requested changes](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#pullrequestreview-6251362586) and then [approved](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#pullrequestreview-6344568254) the final version.

### Team usage
- Togzhan: every run listed above.
- **Not met:** "used at least once by each partner". No `/review-pr` run by Haomiao is recorded. #9 was closed with this criterion documented as unmet ([closing comment](https://github.com/stone-coding/cardwise-cs6983-p3/issues/9#issuecomment-7746261638)).
