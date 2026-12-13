# CLAUDE.md evolution and auto-memory (#18)

Evidence for the rubric item "Claude Code Mastery: CLAUDE.md @imports + git evolution + auto-memory". Everything below comes from the real repository history and real Claude Code sessions on Haomiao's machine. Nothing is reconstructed.

## 1. CLAUDE.md evolution (`git log --follow -p CLAUDE.md`)

| Commit | Date | What changed and why |
|---|---|---|
| `d742903` | 2026-11-22 | `/init` baseline, committed unedited ([raw output](../../hw4/evidence/CLAUDE.init-output.md)) |
| `7264456` | 2026-11-22 | HW4 iteration. Adds commands, architecture decisions (pure logic, integer cents, result objects, deterministic ordering), strict TDD rules, the OWASP section, `@imports`, permissions and context strategy |
| `7d763d6` | 2026-11-25 | Project 3 context. Adds the pair, the backlog, branch-per-issue, the "never fabricate standups or reviews" rule, and imports the DoD |
| `b44c2a4` | 2026-12-02 | Skills and MCP workflow (`/add-feature`, GitHub MCP via `GITHUB_PAT`) |
| `8be7722` | 2026-12-06 | **Prisma/Postgres (#2).** DB commands, Docker Postgres, `getDb()` as the only DB access, integration tests that never reset databases |
| `1973cf1` | 2026-12-06 | **RBAC (#3).** Server-side Data Access Layer guards, roles read from the DB, `proxy.ts` only as an optimistic redirect, new **A01/A07** OWASP entries |
| `57f162f` | 2026-12-06 | **Sprint 1 CI/tooling (PR #45).** Lint, coverage and gitleaks commands. The six required CI checks. Hooks and `security-reviewer` workflow. Server pages + server actions replace the HW4 client-only page. Insert-only seed and DB CHECKs. Merge-commit-only policy |

**@imports:** `@docs/MVP_SCOPE.md`, `@docs/PROJECT_PROPOSAL.md` and `@docs/project3/DEFINITION_OF_DONE.md`. The `/memory` screenshot below shows Claude Code loading all three as `@-imported`.

**OWASP kept current:** the section grew from A03, A04, A05, A06 and XSS (HW4) to also cover A01 (guards, IDOR denial tests) and A07 (Auth.js cookies, `safeCallbackUrl`) as auth landed. Each entry points to the code that enforces it.

## 2. `/memory` in a real session

Captured by Haomiao on 2026-12-06 at 10:31 PST, in the same Claude Code session that ran Sprint 1. Cropped to remove the IDE status bar and an unrelated line of session text; nothing else was changed.

![/memory showing auto-memory on, CLAUDE.md with three @-imports, and user instructions](memory/memory-command-2026-12-06.png)

It shows:
- **Auto-memory: on**
- **Project instructions:** `./CLAUDE.md` (checked in), plus the three `@-imported` docs
- **User instructions:** `~/.claude/CLAUDE.md` (personal and not committed; its contents are not reproduced here)
- the auto-memory folder

## 3. Auto-memory entries (real files)

Claude wrote these to the project's auto-memory folder (`~/.claude/projects/<project>/memory/`) at 09:26 PST on 2026-12-06. They capture two process decisions Haomiao made earlier in the session. The folder is outside the repo; the bodies are quoted here with the frontmatter trimmed.

`MEMORY.md` (the index loaded into every session):
```
- [Push and GitHub writes](push-and-github-writes.md) — Haomiao pushes; Claude opens PRs and merges with merge commits via gh (MCP PAT can't merge)
- [Togzhan coordination](togzhan-coordination.md) — don't take over her issues or message her; authentic standups only
```

`push-and-github-writes.md` (type: feedback):
> `git push` stays denied in `.claude/settings.json`. Haomiao pushes with `! git -C <repo> push -u origin <branches>` when asked. Claude batches the branches into one command. As of 2026-12-06, Claude is approved to open PRs, post genuine review findings, merge verified PRs with **merge commits only** (squash and rebase merges are disabled on the repo), and close issues once they are fully complete. The GitHub MCP PAT is Contents read-only, so `merge_pull_request` returns 403. Merge with `gh pr merge --merge --match-head-commit <sha>` instead.
> **Why:** Haomiao wants control of what reaches GitHub, but doesn't want to confirm routine approved operations again.

`togzhan-coordination.md` (type: feedback):
> Don't take over Togzhan's unfinished features (#5 Card Comparison, #6 CPP UI, #7 worktrees, #9 /review-pr) or post messages to her on Haomiao's behalf. Haomiao communicates with her directly. Use only authentic standups for #1, and never fabricate or backdate them.
> **Why:** this is a graded pair project. Partner work and pair-process evidence must be real and attributable.

Neither file contains secrets, tokens or personal data beyond the partners' names, which already appear throughout the repo.

## 4. How the memory was used

The Sprint 1 session ran out of context once and was compacted. After that, the conversation summary was the only record of earlier turns, and Claude Code loaded `MEMORY.md` and both entries back into context. The behaviour afterwards follows them, and the repository and GitHub can confirm it:

| Memory rule | Observable behaviour after compaction |
|---|---|
| Haomiao pushes; Claude batches branches into one command | Every branch after compaction was pushed by Haomiao with a single `! git -C … push` that Claude prepared. Claude ran no `git push`. |
| MCP merge returns 403, so use `gh pr merge --merge --match-head-commit` | PRs #35, #37, #38, #39, #41, #42, #43 and #45 were all merged with merge commits pinned to the verified head SHA (for example `3520729`, `948f7ac`, `bc87ae2` and `cd0479e` on `main`) |
| Merge only verified PRs; never bypass CI | Each merge happened only after all required checks passed. #42 and #43 were held until `gitleaks` actually ran on them. |
| Don't take over Togzhan's work or message her | Togzhan's PR #33 (#9) and issues #5, #6 (UI) and #7 were left untouched and marked "awaiting partner" in the tracker. No comments were posted on her behalf. |
| Authentic standups only | No standup, retro or review files were created. #1 stays open. |

## Acceptance criteria (#18)
- [x] CLAUDE.md has ≥3 meaningful revisions visible in `git log -p CLAUDE.md`: 7 commits; `8be7722`, `1973cf1` and `57f162f` are P3 architecture changes
- [x] Auto-memory evidence from real sessions: the `/memory` screenshot (§2), the memory files (§3) and the behaviour that followed them (§4)
- [x] OWASP section kept current: A01 and A07 added with auth (`1973cf1`); CI security gates documented (`57f162f`)
- [x] No secrets in CLAUDE.md or memory
