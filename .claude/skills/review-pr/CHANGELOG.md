# /review-pr changelog

## v2 (2026-12-06)

v2 is based on the first two real runs of v1:

| Run | PR | Posted comment | Session export |
|---|---|---|---|
| 1 | [#33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33) (the skill's own PR, docs/skill only, no CI yet) | [comment](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7460246432) | `2026-12-06-075621-local-command-caveatthe-command-below-was-run-d.txt` (not committed) |
| 2 | [#52](https://github.com/stone-coding/cardwise-cs6983-p3/pull/52) (Playwright MCP config + docs, full CI) | [comment](https://github.com/stone-coding/cardwise-cs6983-p3/pull/52#issuecomment-7472660992) | `hw5-04-review-pr52-run2.txt` (not committed) |

The v1 text is kept unchanged in [`versions/SKILL.v1.md`](versions/SKILL.v1.md).

### Changes

**a. One Bash call per command**
- *Observed:* in both runs, commands were chained with `;`, `&&` and `echo` in one Bash call. In run 2, for example, `gh pr view`, `gh pr checks` and a `package.json` lookup ran in one call with `echo` separators, and the screenshot extraction used a shell variable and a `for` loop. A chained command doesn't match the `allowed-tools` patterns (`Bash(gh pr view:*)` and so on), so it caused extra permission prompts. In run 1 the export collapses the commands; the extra prompts are shown in the author's permission-prompt screenshots (kept in individual HW5 evidence).
- *Changed:* a new "Shell rules" section: each command is its own Bash call; no `;`, `&&`, `||`, `|`, `echo`, variables, loops or subshells. Step 2 lists the three `gh` commands as three separate calls.
- *Why:* the pre-approved read-only commands should run without prompts, so the only prompt the user sees is the one for `gh pr comment`.

**b. Secret scan without shell pipelines**
- *Observed:* run 1 did the secret scan with a `grep` pipeline and a regex variable over the diff (shown in the author's permission-prompt screenshots (kept in individual HW5 evidence); the export only says "a pattern scan of the full diff"). The user couldn't check what the pattern covered.
- *Changed:* the hard rule now says to scan by reading the `gh pr diff` output, PR body and commit messages directly, never through a shell pipeline.
- *Why:* the scan has to be something the user can check. It also follows from rule a.

**c. Empty C.L.E.A.R. table is INFO, not WARN**
- *Observed:* both runs marked the PR template WARN partly because the C.L.E.A.R. review table was empty (#33: "C.L.E.A.R. table is empty"; #52: "C.L.E.A.R. table empty"). But the template says the reviewer fills that table, so it is always empty before the first review.
- *Changed:* added an **INFO** status. An empty C.L.E.A.R. table is INFO with a suggestion to fill it from the comment. The same applies to a reviewer-agent link that is still pending (both runs flagged "link will be added"/"to be added once posted" as WARN for the same reason).
- *Why:* a WARN for something that can't be done yet is noise and hides real warnings.

**d. Test status from CI and the base branch, not the local checkout**
- *Observed:* run 1 reported "not configured (no lint script)" because v1 hardcoded that text in Step 3d and the comment template. In run 2 the local worktree (`feat/9-review-pr-skill`) had no `lint` script, but `main` did (`eslint . --max-warnings=0 && prettier --check .`) and the CI `lint` job passed. The review had to override the skill's instruction.
- *Changed:* Step 3d takes lint/typecheck/test status from `gh pr checks`, and checks whether a script exists with `git show origin/<baseRefName>:package.json`. The hardcoded "no lint script" text was removed from Step 3d and from the comment layout.
- *Why:* the local checkout can be on any branch. CI on the PR and the PR's base branch are what the PR is actually measured against.

**e. Commit order from `gh pr view`; WARN when commit files aren't local**
- *Observed:* run 1's C.L.E.A.R. "Logic" finding noted that `gh pr view --json` has no per-commit file lists, so checking "the first commit that touches tests" needs `git show`, which fails when the commits aren't local.
- *Changed:* Step 3c takes the order from the `commits` array of `gh pr view`, uses `git show --stat <sha>` per commit when available, and otherwise marks WARN with "per-commit files not available locally (<sha>)". It never guesses from the commit message.
- *Why:* a TDD verdict must rest on evidence, not on commit messages that could be wrong.

**f. Shorter comment: summary on top, details collapsed**
- *Observed:* both posted comments were long (run 1 had six sections plus six suggested actions; run 2 had five long sections plus five). The status table was useful, but the rest was hard to scan on the PR page.
- *Changed:* the summary table, suggested actions and C.L.E.A.R. table stay on top. PR template, TDD, test results and security details go in `<details>` blocks, and N/A security bullets are listed on one line.
- *Why:* the partner reviewer should see the verdict and actions first.

**g. Draft lifecycle: verify, then show; write only after yes; re-ask on changes**
- *Observed:* in run 1, several `SKILL.md` citations were offsets into the `gh pr diff` output, not file lines (each 6 too high). They were fixed **after** the user approved the draft and posted without asking again (export lines 173–186). In run 2 the comment was written to the temp file **before** the user said yes.
- *Changed:* a new Step 5 "Verify the draft before showing it": check every `path:line` against the file (hunk header or `git show <headRefOid>:<path>`) and every SHA against the commit list, without writing any file. The Citations rule in Step 3 forbids diff offsets. Step 6 writes the temp file only after yes, with the exact approved text; any change after approval must be shown and re-approved.
- *Why:* the user approves a specific text. What gets posted must be exactly that text, and it must be correct before approval, not after.

**h. Optional `security-reviewer` sub-agent**
- *Observed:* run 1 reported "security-reviewer … doesn't exist yet (#13)". By run 2, #13 was closed and `.claude/agents/security-reviewer.md` existed on `main` (not on the `feat/9` branch). v1 still said not to call it.
- *Changed:* Step 3e offers to run the sub-agent when no security-review output is linked, only after an explicit yes and only if the agent file exists in the current checkout. It is never required. Running it without a yes is in the "Never" list.
- *Why:* it closes the §3 "security-reviewer / SAST" gate when the user wants it, without adding an unasked action.

**i. Version labels**
- *Changed:* the title, comment header and footer say v2. The skill now points to this changelog and to `versions/SKILL.v1.md`.

### Other small changes
- `gh pr view` also requests `headRefOid`, so citations can be checked with `git show <headRefOid>:<path>`.
- Step 2 notes that `gh pr checks` exits non-zero when checks are missing, failing or pending; the output decides, not the exit code.
- `git fetch` was added to the "Never" list, matching the existing rule not to fetch branches.
- Local files are read with Read/Grep/Glob instead of `cat`/`grep`/`sed`.

## v1 (2026-12-06)
- First version (`7886f26`). Text in [`versions/SKILL.v1.md`](versions/SKILL.v1.md).
