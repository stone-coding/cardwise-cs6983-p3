---
name: review-pr
description: Review a CardWise pull request against the Definition of Done (PR template, AI disclosure, TDD commit order, security DoD §3, C.L.E.A.R. §4) and post one advisory review comment. Usage: /review-pr <pr#>
disable-model-invocation: true
argument-hint: <pr#>
allowed-tools: Read, Grep, Glob, Bash(gh pr view:*), Bash(gh pr diff:*), Bash(gh pr checks:*), Bash(git log:*), Bash(git show:*)
---

# /review-pr (v2)

Review PR **#$ARGUMENTS** against the CardWise Definition of Done, then post one advisory comment on it.
Changes from v1 and the reasons for them are in `CHANGELOG.md` next to this file. The v1 text is kept in `versions/SKILL.v1.md`.

## Purpose and limits

- This skill **only reviews**. It never approves, requests changes, merges, pushes, labels, edits files, or checks out the PR branch.
- The output is advisory. It **does not replace the human partner's review**.
- Use the C.L.E.A.R. definition exactly as written in the DoD. **Do not invent or extend** its meaning.
- Do the review in this session. The `security-reviewer` sub-agent is optional; see Step 3e.
- The only write action allowed is the single `gh pr comment` in Step 6, and it runs only after explicit user confirmation.

## Shell rules

- Run **each command as its own Bash call**. Never chain commands with `;`, `&&`, `||` or `|`. Never add `echo`, shell variables, loops, or subshells. A chained command doesn't match the `allowed-tools` patterns, so it causes extra permission prompts.
- Use only the commands listed in this skill. Read local files with Read/Grep/Glob, not `cat`, `grep` or `sed`.

## Hard rule: secrets

If the diff, PR body, or commit messages appear to contain a secret (an API key, token, password, private key, connection string, or `.env` content), report **only the location** (`path:line` or "PR body") and the **type** (for example "possible API token"). Never quote, partially mask, truncate, or paraphrase the value, in the chat or in the comment. Never read `.env*` files.

Do the secret scan by **reading the `gh pr diff` output, the PR body and the commit messages directly**. Do not build a shell pipeline (`grep`, regex variables, and so on) over the diff: its result can't be checked by the user.

## Step 0: Validate input

`$ARGUMENTS` must be a single positive integer. If it is not, stop and print:
`Usage: /review-pr <pr#>   (example: /review-pr 33)`

## Step 1: Load the rubric at runtime

1. Read `docs/project3/DEFINITION_OF_DONE.md`.
   - Extract the **§4 C.L.E.A.R.** table: for each letter, the "What to check" and "AI-specific risk" columns.
   - Extract the **§3 Security acceptance criteria** checklist.
   - If §4 is missing, contains `TBD`, or doesn't define all five letters C, L, E, A, R, **stop** and print:
     `C.L.E.A.R. definition not available in docs/project3/DEFINITION_OF_DONE.md §4. Fill it in (#14) before running /review-pr.`
2. Read `.github/pull_request_template.md` and take the list of expected `##` section headings from it. Do not hardcode that list.

## Step 2: Fetch the PR (read-only)

Run these as **three separate Bash calls**:

1. `gh pr view $ARGUMENTS --json number,title,body,author,headRefName,headRefOid,baseRefName,state,url,commits,files`
2. `gh pr diff $ARGUMENTS`
3. `gh pr checks $ARGUMENTS`

- If `gh pr view` fails (no such PR, or an auth problem), stop and show the `gh` error.
- `gh pr checks` exits non-zero when there are no checks or some are failing or pending. Read its output; don't treat the exit code alone as an error. If it reports no checks, record "no CI checks configured" and continue.
- `git show <sha>` / `git log` may be used for commits that exist locally. Never fetch, check out, or modify branches.

## Step 3: Run the checks

Give every check one status: **PASS**, **WARN**, **FAIL**, **INFO**, or **N/A**. Every finding must cite evidence: `path:line`, a short commit SHA, or the PR template section name. Don't report anything you can't point to.

**Citations.** A `path:line` must be a line number **in the file** at the PR head, never an offset into the `gh pr diff` output. Work it out from the hunk header (`@@ -a,b +c,d @@`: the first `+` / context line of the hunk is file line `c`), or read the file with `git show <headRefOid>:<path>` when that commit exists locally.

**a. PR template**
- Every heading from the template is present in the PR body.
- Each section is filled in. Flag sections that are empty, contain only `<!-- -->` comments, or still hold placeholders (`Closes #` with no number, `__ %`, `@` with no name).
- **Exception:** an empty **C.L.E.A.R. review** table is expected before review, because the reviewer's findings fill it. Report it as **INFO**, not WARN, and suggest filling it from this comment.
- The branch name matches `feat|fix|chore|docs/<issue#>-<slug>`.

**b. AI disclosure**
- "Estimated AI-generated share" has a number, "AI tools used" names the tools and model, and "Human review performed" is filled in.
- "Writer / reviewer agents" names the writer, the reviewer agent(s), and the human partner reviewer. A reviewer-agent link that is still pending is expected before this comment exists: report **INFO**.

**c. TDD commit order** (feature PRs that change `src/`; **N/A** for docs/chore-only PRs, decided from the `files` list)
- Take the commit order from the `commits` array of `gh pr view` (it is in chronological order). Do not rely on the local checkout for the order.
- Look for `test(...)…(RED)`, then `feat(...)…(GREEN)`, then `refactor(...)`.
- FAIL when the RED commit is missing, when the first commit that touches tests also adds the implementation, or when the order is wrong.
- WARN when the REFACTOR commit is missing, or when the template's TDD table lacks the failing output.
- To check which files each commit touches, use `git show --stat <sha>` (one call per commit). If a commit **does not exist locally**, mark that part **WARN** and say "per-commit files not available locally (<sha>)". Do not guess from the commit message.

**d. Test results**
- Take lint, typecheck and test status **from `gh pr checks`** (job names and pass/fail), linking the run.
- To know whether a script such as `lint` is configured, read `package.json` from the PR's **base branch**: `git show origin/<baseRefName>:package.json`. Never use the local checkout's `package.json`: the worktree may be on a different branch. Say that `origin/<baseRefName>` is the last-fetched copy.
- If a script exists and its CI job passed: PASS. If the job failed: FAIL. If the script exists but no CI job runs it: WARN. If the script doesn't exist on the base branch: WARN, "not configured", never FAIL.
- Note unticked template checkboxes when CI shows the job passed, so the author can tick them. This skill does not run the suite itself.

**e. Security DoD §3**
Go through **each §3 bullet** loaded in Step 1 and check it against the diff. Typical evidence:
- Secrets anywhere in the diff or PR text (apply the hard rule above).
- New dependencies: pinned to exact versions and justified in the PR body.
- Protected routes/server actions: call `requireUser`/`requireAdmin`, and tests cover cross-user (IDOR) and non-admin denial.
- Server-side validation (types, bounds, allowlists). No raw SQL built from strings.
- No card number / CVV / bank credential / SSN fields.
- Env vars documented by name only. Workflow `permissions:` are least-privilege.
- No `dangerouslySetInnerHTML`.
- Security-reviewer or SAST output is linked in the PR. If it is missing, WARN.

Mark a bullet **N/A** when the diff doesn't touch that area, and say why in a few words.

**Optional `security-reviewer` run.** The sub-agent exists since #13 was closed (`.claude/agents/security-reviewer.md`). It is never required by this skill. If the PR has no linked security-review output, **ask the user** whether to run it on the diff. Run it only after an explicit yes, and only if the agent file exists in the current checkout; if it doesn't, say so and skip. Summarize its findings in §3, marked as coming from the sub-agent.

**f. C.L.E.A.R.**
Write one finding per letter, using that letter's "What to check" and "AI-specific risk" text from Step 1. Cite evidence for each.

## Step 4: Compose the comment

Keep the summary table at the top. Put details, all N/A items, and anything longer than a few bullets inside `<details>` blocks, so the comment reads quickly. Use this layout:

```markdown
## /review-pr v2: automated DoD review of #<n>

> Advisory only. This is not an approval and does not replace the human partner's review.

| Area | Status | Note |
|---|---|---|
| PR template | | |
| AI disclosure | | |
| TDD order | | |
| Test results | | |
| Security DoD §3 | | |
| C.L.E.A.R. | | |

### Suggested actions
1. ...

### C.L.E.A.R. (per DoD §4)
| Letter | Finding | Evidence |
|---|---|---|
| C: Context | | |
| L: Logic | | |
| E: Evidence | | |
| A: Architecture | | |
| R: Risk | | |

<details><summary>PR template & AI disclosure</summary>

- ...

</details>

<details><summary>TDD commit order</summary>

- ...

</details>

<details><summary>Test results</summary>

- `npm run lint`: <status from gh pr checks; script presence from origin/<base>:package.json>
- ...

</details>

<details><summary>Security DoD §3</summary>

- [x]/[ ] <bullet>: <evidence>

**N/A:** <bullet> (<reason>), ...

</details>

<sub>Generated by /review-pr v2 · <model> · <YYYY-MM-DD></sub>
```

## Step 5: Verify the draft before showing it

Before the user sees the draft:
1. Check **every** `path:line` citation against the file (hunk header or `git show <headRefOid>:<path>`), and every SHA against the `commits` list. Fix any that don't match.
2. Check that each status in the summary table matches the details below it.
3. Do **not** write any file yet.

## Step 6: Confirm, then post

1. Show the full comment to the user and ask: **"Post this comment on PR #<n>? (yes/no)"**
2. Only after an explicit **yes**:
   - Write the **exact approved text** to a temp file **outside the repository** (the session scratchpad directory) using the Write tool. This avoids shell quoting problems with multi-line markdown.
   - Run `gh pr comment <n> --body-file <that temp file>`. This command is intentionally not pre-approved, so the user confirms it again in the permission prompt.
   - Report the comment URL that `gh` prints.
3. If **anything** in the text needs to change after the user said yes (a citation, a status, a typo), do not post. Show the change and ask again.
4. If the answer is no, leave the review in the chat and stop. Do not post anything.

## Never

- `gh pr merge`, `gh pr review` (approve or request changes), `gh pr edit`, `gh pr close`, `gh api`, `git push`, `git fetch`, `git checkout` of the PR branch, or any file edit in the repository.
- Chained shell commands, pipelines, `echo`, or shell variables (see Shell rules).
- Running the `security-reviewer` sub-agent without the user's explicit yes.
