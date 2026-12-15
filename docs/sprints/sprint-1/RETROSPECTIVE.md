# Sprint 1 Retrospective — 2026-11-25 → 2026-12-06

> **STATUS: NOT YET HELD.** Proposed date: 2026-12-06. Fill in only after the retrospective takes place.

| Field | Value |
|---|---|
| Date / time (actual) | |
| Attendees | |

## Sprint goal: met?
<!-- Yes / partially / no, with evidence links. -->

## Completed vs. planned
| Issue | Planned owner | Outcome (merged PR / carried over) |
|---|---|---|
| | | |

## What went well

## What didn't go well

## Claude Code workflow observations
<!-- Skills, hooks, MCP, agents, worktrees: what helped and what got in the way. -->

## Contribution balance check
| Partner | Commits (`git shortlog -sn`) | PRs authored | PRs reviewed | Standups |
|---|---|---|---|---|
| Haomiao | | | | |
| Togzhan | | | | |

## Action items for next sprint
| Action | Owner | Due |
|---|---|---|
| | | |

---

## Draft: Togzhan's input (2026-12-14)

Draft, not yet discussed with Haomiao. To be merged into the template above after his input.

# Sprint 1 Retrospective — 2026-11-25 → 2026-12-06

> **STATUS: HELD ASYNC.** Drafted by Togzhan on 2026-12-14; Haomiao adds his input in the PR. Facts below are from git history, PRs and Slack.

| Field | Value |
|---|---|
| Date / time (actual) | Async: Togzhan 2026-12-14; Haomiao: _ |
| Attendees | Togzhan Usseiin, Haomiao Shi (async, in writing) |

## Sprint goal: met?
**Yes, after merge.** Database, auth, wallet, CI, hooks, the security-reviewer agent, Gitleaks, both skills (`/add-feature`, `/review-pr`), GitHub MCP, Playwright MCP, the Vercel preview, Card Comparison (#5), the CPP Calculator (#6) and parallel worktrees (#7) are merged on main.

## Completed vs. planned
| Issue | Planned owner | Outcome |
|---|---|---|
| #2 #3 #4 #8 #12 #15 #17 #18 | Haomiao | Merged |
| #13 security-reviewer, #16 Gitleaks | Togzhan | Merged (implemented by Haomiao) |
| #6 CPP Calculator | Togzhan | Merged (PR #32 logic, PR #54 page) |
| #5 Card Comparison | Togzhan | Merged (PR #55) |
| #7 Parallel worktrees | Togzhan | Merged; evidence in `worktrees.md` (PR #55) |
| #9 `/review-pr` skill | Togzhan | Merged (PR #33, v1 → v2.1 + `protect-git-options` hook); partner's own run pending |
| #10 MCP | Shared | GitHub MCP merged (Haomiao); Playwright MCP merged (PR #52, Togzhan) |
| #12 Stop hook on Windows | — | Fixed by Togzhan (PR #53), merged |
| #14 Writer/reviewer PRs | Shared | Haomiao reviewed #33, #52–#55; Togzhan reviewed #57, #58, #59 |
| #1 Planning, standups, retro | Shared | Planning record not filled; this retro held async |

## What went well
- **TDD caught real mistakes, not only the planned cases.** In #5, cycle-3 tests passed while the code didn't exist yet (they compared `undefined` with `undefined`); they were rewritten to fail for the right reason before the RED commit. A first draft of the git-options hook blocked its own commit message, which a second RED round fixed.
- **Partner review found a real security problem.** On PR #33 the review found that pre-approved `git log`/`git show` could write files. Testing the first fix showed `settings.json` still allowed them, which led to a tested PreToolUse hook.
- **The security-reviewer agent found real issues on every PR it ran on**, and each was fixed with a RED/GREEN pair or justified in writing.
- **Parallel worktrees** allowed #5 and #6 to be built at the same time without conflicts.
- **Shared tooling (hooks, CI, Gitleaks, PR template)** kept checks consistent across both partners' PRs.
- **Merge commits (no squash)** kept the full RED/GREEN/REFACTOR history of #33, #54 and #55 on main.
- Haomiao: _

## What didn't go well
- **No planning meeting record.** Ownership in `TEAM_RESPONSIBILITIES.md` stayed "proposed", and later ownership changes had no recorded agreement. As a result, #20 was implemented twice (PR #60 merged, PR #70 duplicate).
- **Windows compatibility of shared tooling:**
  - the Stop hook failed with `spawnSync npm ENOENT` and reported false test failures (fixed in PR #53);
  - the integration test setup failed with `spawnSync npx ENOENT` (fixed in PR #69);
  - `core.autocrlf=true` makes local `npm run lint` fail on 77–145 unchanged files (CI unaffected).
- **Local environment wasn't documented.** New worktrees had no `node_modules` or `.env`, so the Stop hook failed and pages crashed with `DATABASE_URL is not set`. Local Postgres and a personal GitHub OAuth app were set up on 12-13.
- **Vercel previews weren't usable for manual checks:** preview deployments require Vercel team access, and new PRs' previews later failed (likely the Neon Free 10-branch limit).
- **GitHub MCP didn't connect locally** ("Authorization header is badly formatted", `GITHUB_PAT` not set); `gh` was used instead.
- **Review turnaround was sometimes over a day.**
- Haomiao: _

## Claude Code workflow observations
- A skill's `allowed-tools` can only add approvals; project `settings.json` allow rules still apply. A live test showed `git show --output` ran without a prompt, so real limits need a hook, not only skill text.
- Hooks worked as designed: `protect-env-bash` blocked Claude Code from running a command that referenced `.env`, and it asked the user to run it instead of working around the hook.
- Hooks and skills load at startup: after editing them, Claude Code had to be restarted, otherwise the old version was still used.
- Auto mode hides permission prompts, so manual mode is needed when testing permissions.
- The Stop hook means RED and GREEN happen in one turn; the separate RED commit and its captured output still show test-first.
- Each new worktree needs its own `npm install` and `.env`.
- Claude Code's edit tool sometimes turned `\u` escapes into real invisible characters ("Trojan Source" risk); a byte-level scan before each commit caught it every time.
- A second security review showed the first card-number rule was both too weak (dots or double spaces got through) and too strict (it rejected date ranges). The fix was a Luhn check after NFKC normalisation, with each bypass pinned by a RED test.
- AI review needs human checking: `/review-pr` flagged README CI stages as missing because it only sees the PR branch, while they were already on main.
- The app uses the server's UTC date for "today", which differs from local time in the evening (found during the manual check of the bonus tracker).
- Long sessions use a lot of context; `/clear` between tasks and `/compact` within long tasks keep it manageable.
- Haomiao: _

## Team contribution
Facts from merged and open PRs as of 2026-12-14.

### Togzhan
| Area | Done |
|---|---|
| Module 2: Card Comparison (#5) | `compareCards` with 4 TDD cycles + REFACTOR; `/compare` page (server-side GET form, accessible table, "Best"/"(base)"/"Not listed" labels); access tests from the security review; manual check (PR #55, merged) |
| Module 3: CPP Calculator (#6) | `calculateCpp` with 3 TDD cycles (PR #32, merged); `parseCppInput` RED → GREEN → REFACTOR and `/cpp` page with Assumptions box; manual check (PR #54, merged) |
| Parallel worktrees (#7) | #5 and #6 built in two worktrees; evidence in `worktrees.md` (merged) |
| Skill `/review-pr` (#9) | v1 → v2 → v2.1 from real usage; used on #33, #52, #57, #58, #59 (PR #33, merged) |
| Security hook | `protect-git-options` PreToolUse hook with TDD (2 RED rounds), blocking git options that write files or run programs (PR #33, merged) |
| Playwright MCP (#10) | Shared `.mcp.json` entry, pinned version, `--isolated`, usage evidence (PR #52, merged) |
| Bonus tracker hardening (#20) | Card-number detection (Luhn, any separator), invisible-character and card-id checks in `/tracker`; 2 TDD cycles + 2 security reviews (PR #73). Parallel tracker implementation in PR #70 (closed as duplicate of #60) |
| Windows tooling fixes | Stop hook `npm` fix (PR #53, merged); integration setup `npx` fix (PR #69) |
| Local environment | Local Postgres + personal GitHub OAuth app for manual checks and integration tests |
| Reviews (#14) | `/review-pr` + C.L.E.A.R. reviews of #57, #58, #59 |

### Haomiao
| Area | Done |
|---|---|
| _ | _ |

## Action items for next sprint
| Action | Owner | Due |
|---|---|---|
| Record ownership changes in Slack or PLANNING.md before work starts | Both | ongoing |
| Post standups on the planned dates | Both | each standup date |
| Review partner PRs within 24 hours | Both | ongoing |
| Merge PRs with a merge commit (no squash) to keep TDD history | Both | ongoing |
| Add a "Local setup on Windows" section to the README (Postgres, OAuth app, `.env` per worktree) | Togzhan | 12-15 |
| Merge the Windows integration-setup fix (PR #69) | Both | 12-15 |
| Free Neon branches so Vercel previews work for new PRs | Haomiao | 12-15 |
| Haomiao: _ | | |
