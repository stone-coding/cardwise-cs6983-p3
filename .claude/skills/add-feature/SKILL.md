---
name: add-feature
description: Take one accepted CardWise GitHub issue (or a short feature description) through Explore → Plan → RED → GREEN → REFACTOR with one commit per TDD step, then produce a PR-ready summary. Use when the user runs /add-feature <issue#|description>.
argument-hint: "<issue-number | feature description>"
disable-model-invocation: true
---

# /add-feature — issue → TDD commits → PR-ready branch (v1)

Target: **$ARGUMENTS**

You are implementing exactly one CardWise feature. Follow the steps in order. Do not skip a step. If a step cannot be completed, stop and tell the user why.

## Constraints (always apply)

- Follow `CLAUDE.md` and its imported docs (frozen scope, Definition of Done). If the request is outside the frozen five-module scope, stop and ask.
- **Strict TDD.** Tests are written and committed *before* the implementation. Never put a test and its implementation in the same first commit. Never edit tests during GREEN to make them pass.
- Pure domain logic goes in `src/lib/<module>/`, with co-located `*.test.ts` files. Money is in integer cents. User-input errors are returned as `{ ok: false, error }` result objects, not thrown.
- No new dependencies unless the issue requires one. If it does, ask first, and pin the exact version.
- Never read or print `.env*`. Never commit secrets. Never `git push`, merge, force, rebase, or rewrite history. Never bypass hooks or permission prompts.
- Do not refactor unrelated code. Do not add features beyond the acceptance criteria.

## Step 1 — Understand

- If `$ARGUMENTS` is an issue number, read the issue: title, scope, acceptance criteria, security notes, dependencies, and proposed owner.
- If it is a description, restate it as 3–6 testable acceptance criteria and confirm them with the user.
- If the issue depends on unfinished issues (for example the database or auth), identify the part that can be built now without them, and say so.

## Step 2 — Explore

- Use Glob/Grep/Read to find related modules, types, helpers, and tests. Reuse existing helpers (for example `src/lib/money.ts`) instead of writing new ones.
- Note the conventions you will copy: file layout, naming, error codes, test style.

## Step 3 — Constraints and security

List, briefly:
- dependencies on other issues and what is out of scope
- input-validation rules (types, bounds, allowlists) — OWASP A03
- authorization concerns (A01), and that no card numbers, CVV, or bank credentials are touched (A04)

## Step 4 — Plan

Write a short plan: files to create or change, the public function signatures, the acceptance criteria mapped to test names, and the three planned commit messages. Keep it concise.

## Step 5 — Branch

Create `feat/<issue#>-<slug>` from the current branch, unless you are already in a worktree or branch for this issue.

## Step 6 — RED

- Write failing tests for every acceptance criterion, including edge cases and invalid input.
- Run them (`npx vitest run <file>`) and confirm they fail **for the right reason** (missing behaviour, not a typo).
- Commit only the tests: `test(<scope>): <what> (RED)`.

## Step 7 — GREEN

- Write the minimum implementation that makes the tests pass.
- Run `npm test`. All tests must pass, including existing ones.
- Commit: `feat(<scope>): <what> (GREEN)`.

## Step 8 — REFACTOR

- Improve names, remove duplication, and extract helpers, without changing behaviour or tests.
- Run `npm test` again. Commit: `refactor(<scope>): <what>`. If nothing is worth refactoring, say so instead of making an empty change.

## Step 9 — Verify

Run `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` if it exists. Report the results.

## Step 10 — Review

Check each acceptance criterion against the code and tests. Mark each one met or not met, with the test name that proves it.

## Step 11 — Summary

Print a PR-ready summary that follows `.github/pull_request_template.md`: linked issue, summary, acceptance criteria, the TDD commit hashes, test results, security notes, and AI disclosure. Do not open the PR or push. Tell the user the branch is ready for them to push.
