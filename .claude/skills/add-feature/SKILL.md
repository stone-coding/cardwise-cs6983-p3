---
name: add-feature
description: Take one accepted CardWise GitHub issue (or a short feature description) through Explore → Plan → RED → GREEN → REFACTOR with one commit per TDD step, captured test evidence, and a PR-ready summary. Use when the user runs /add-feature <issue#|description>.
argument-hint: "<issue-number | feature description>"
disable-model-invocation: true
---

# /add-feature — issue → TDD commits → PR-ready branch (v2)

Target: **$ARGUMENTS**

You are implementing exactly one CardWise feature, or one clearly bounded slice of one. Follow the steps in order. If a step cannot be completed, stop and tell the user why.

## Constraints (always apply)

- Follow `CLAUDE.md` and its imported docs (frozen scope, Definition of Done). If the request is outside the frozen five-module scope, stop and ask.
- **Strict TDD.** Tests are written and committed *before* the implementation. Never put a test and its implementation in the same first commit. Never edit tests during GREEN to make them pass.
- Pure domain logic goes in `src/lib/<module>/`, with co-located `*.test.ts` files. Money is in integer cents (reuse `src/lib/money.ts`). User-input errors are returned as `{ ok: false, error }` result objects, not thrown.
- No new dependencies unless the issue requires one. If it does, ask first, and pin the exact version.
- Never read or print `.env*`. Never commit secrets. Never `git push`, merge, force, rebase, or rewrite history. Never bypass hooks or permission prompts.
- Never close, relabel, re-milestone, or reassign issues, and never post to GitHub without asking the user first.
- Do not refactor unrelated code. Do not add features beyond the acceptance criteria.

## Step 0 — Preflight (once, before anything else)

Run these and note the results; they decide later steps:
- `git status --short` and `git branch --show-current`. If there are uncommitted changes to tracked files, stop and ask.
- `git fetch origin` (read-only).
- Read the `scripts` block of `package.json`. Only run scripts that exist; record missing ones (for example `lint`) as "not configured" instead of running them.
- Node: run npm commands through nvm as `CLAUDE.md` describes (`source ~/.nvm/nvm.sh && nvm use 22`).

## Step 1 — Understand the issue

- If `$ARGUMENTS` is an issue number, read it **with GitHub MCP** when the `github` server is connected: `mcp__github__issue_read` with `method: get`, then `method: get_comments` (comments often change the scope). Fall back to `gh issue view <n> --comments` only if MCP is unavailable, and say which one you used.
- Record: title, scope, acceptance criteria (verbatim), security notes, dependencies, proposed owner. If the proposed owner is not the current user, stop and ask.
- If it is a description, restate it as 3–6 testable acceptance criteria and confirm them with the user.

## Step 2 — Decide: whole issue or slice

Check each dependency the issue lists. If any is still open (for example the database #2 or auth #3), this run is a **slice**:
- Build a table of **every** issue acceptance criterion with a status: `IN THIS SLICE`, `ALREADY MET (existing code)`, or `DEFERRED — needs #N`.
- Write the slice's own testable criteria (the part buildable now with pure functions).
- A slice must reference the issue with `Refs #N`, never `Closes #N` (merging would auto-close an unfinished issue).

## Step 3 — Explore

- Use the Glob and Grep tools (not shell `grep --include=…`, which breaks in zsh) and Read to find related modules, types, helpers, and tests.
- Note the conventions you will copy: file layout, naming, error-code style, test style. Reuse existing helpers.

## Step 4 — Constraints and security

List, briefly: out-of-scope items; input-validation rules (types, bounds, allowlists — A03); authorization (A01: who may read or change the data, and a test for every denial path); and confirmation that no card numbers, CVV, or bank credentials are touched (A04).

## Step 5 — Plan

Write a short plan: files to create or change, public signatures, each slice criterion mapped to test names, and the three commit messages. Then continue (no approval stop) unless the plan changes scope or adds a dependency.

## Step 6 — Branch from main

- Create `feat/<issue#>-<slug>` from `origin/main`: `git switch -c feat/<n>-<slug> origin/main`.
- Do **not** branch from whatever branch happens to be checked out: another feature's commits would leak into this PR. Exception: you are already on this issue's branch or worktree, or the user names a different base. If the feature truly needs unmerged work from another branch, ask, and record the stacked base in the summary.

## Step 7 — RED

- Write failing tests for every slice criterion, including edge cases, invalid input, and every authorization-denial path.
- Run `npx vitest run <file>` and save the output: `… > <evidence-dir>/red.txt 2>&1` (ask the user for the evidence directory once; default `docs/project3/evidence/test-runs/`).
- Confirm it fails for the right reason:
  - **Existing module:** individual assertions fail on the missing behaviour.
  - **New module:** the suite fails with "Cannot find module/package" and 0 tests run. Confirm the missing path is exactly the planned file (not a typo), and record the number of tests declared (`grep -c "it(\|it.each" <file>`), because the run itself reports "no tests".
- Commit only the tests: `test(<scope>): <what> (RED) (#<n>)`. Put the failure reason in the commit body.

## Step 8 — GREEN

- Write the minimum implementation that makes the tests pass. Run `npm test` (all suites) and save the output to `green.txt`.
- Commit: `feat(<scope>): <what> (GREEN) (#<n>)` with the pass count in the body.

## Step 9 — REFACTOR

- Remove duplication and improve names without changing behaviour or tests (`git diff --stat` must not list any `*.test.ts`).
- Run `npm test`, save to `refactor.txt`, and commit `refactor(<scope>): <what> (#<n>)`. If nothing is worth refactoring, say so instead of an empty commit.

## Step 10 — Verify

Run every check that exists: `npm test`, `npm run typecheck`, `npm run build`, `npm audit`, plus `lint` only if Step 0 found it. Save the combined output to `verify.txt`. Report each as pass, fail, or not configured.

## Step 11 — Review

Re-check the Step 2 table against the code. For each criterion give the status and the exact test name (`describe › it`) that proves it. Confirm `git log --oneline origin/main..HEAD` shows only this issue's commits, in RED → GREEN → REFACTOR order.

## Step 12 — PR-ready summary

Print a summary in the shape of `.github/pull_request_template.md`:
- `Closes #N` for a whole issue, `Refs #N` for a slice, plus the Step 2 table
- TDD commit hashes with an excerpt of the RED failure, and test results
- security notes and AI disclosure (tools used, including GitHub MCP)

Do not open the PR, push, or comment on the issue. Tell the user the branch is ready to push, and offer (do not perform) a GitHub MCP comment on the issue summarising the result.
