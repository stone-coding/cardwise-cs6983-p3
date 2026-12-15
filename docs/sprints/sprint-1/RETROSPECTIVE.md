# Sprint 1 Retrospective — 2026-11-25 → 2026-12-06

> **STATUS: HELD ASYNCHRONOUSLY IN WRITING, AFTER THE SPRINT ENDED.** No synchronous retrospective meeting took place. Each partner wrote their own input separately; the two inputs were not discussed together, so nothing below is a jointly agreed conclusion unless it says so. Observations are attributed to their author.

| Field | Value |
|---|---|
| Sprint period | 2026-11-25 → 2026-12-06 (deadline 2026-12-06) |
| Togzhan's input | Written 2026-12-14; committed in `3869e3c` at 2026-12-14 23:54:45 PST (PR #74) |
| Haomiao's input | Slack `p3-group2-sprint-1and2-retrospective`, posted **2026-12-15 00:36:58 PST** ([permalink](https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797323818725899)); verbatim copy: [`docs/project3/evidence/retrospectives/haomiao-sprint-1-slack.md`](../../project3/evidence/retrospectives/haomiao-sprint-1-slack.md) |
| Attendees | Togzhan Usseiin and Haomiao Shi, each asynchronously and in writing |
| Joint discussion / agreed actions | None recorded |

Posting times come from the Slack permalinks (the `p…` value is the message's Unix timestamp), converted to PST. Haomiao's message is dated "December 15, 2026" in its text, which is the posting date; the period it reports on is Sprint 1 (2026-11-25 → 2026-12-06).

## Delivery timing (verified from GitHub merge times, PST)

| Delivered by the Sprint 1 deadline (≤ 2026-12-06) | Integrated later, during Sprint 2 |
|---|---|
| #32 `calculateCpp` logic (Togzhan, 11-25) | #53 Stop hook on Windows (Togzhan, merged 12-08) |
| #34 `/add-feature` + GitHub MCP, #35 CI, #37 security-reviewer, #38 hooks, #39 Gitleaks, #41 database, #42 auth, #43 wallet, #44 Vercel deploy, #45/#46 CLAUDE.md docs, #49 Privacy/Terms, #50 Google OAuth, #51 OAuth verification (Haomiao, all 12-06) | #52 Playwright MCP (Togzhan, merged 12-13) |
| | #56 C.L.E.A.R. verification record (Haomiao, merged 12-13) |
| | #33 `/review-pr` skill + git-options hook, #54 CPP page, #55 Card Comparison (Togzhan; merged 12-14 evening PST, #55 via #71) |

## Togzhan's input



> Togzhan's note: drafted by Togzhan on 2026-12-14. Facts below are from git history, PRs and Slack.

### Sprint goal: met?
**Yes, after merge.** Database, auth, wallet, CI, hooks, the security-reviewer agent, Gitleaks, both skills (`/add-feature`, `/review-pr`), GitHub MCP, Playwright MCP, the Vercel preview, Card Comparison (#5), the CPP Calculator (#6) and parallel worktrees (#7) are merged on main.

### Completed vs. planned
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

### What went well
- **TDD caught real mistakes, not only the planned cases.** In #5, cycle-3 tests passed while the code didn't exist yet (they compared `undefined` with `undefined`); they were rewritten to fail for the right reason before the RED commit. A first draft of the git-options hook blocked its own commit message, which a second RED round fixed.
- **Partner review found a real security problem.** On PR #33 the review found that pre-approved `git log`/`git show` could write files. Testing the first fix showed `settings.json` still allowed them, which led to a tested PreToolUse hook.
- **The security-reviewer agent found real issues on every PR it ran on**, and each was fixed with a RED/GREEN pair or justified in writing.
- **Parallel worktrees** allowed #5 and #6 to be built at the same time without conflicts.
- **Shared tooling (hooks, CI, Gitleaks, PR template)** kept checks consistent across both partners' PRs.
- **Merge commits (no squash)** kept the full RED/GREEN/REFACTOR history of #33, #54 and #55 on main.

### What didn't go well
- **No planning meeting record.** Ownership in `TEAM_RESPONSIBILITIES.md` stayed "proposed", and later ownership changes had no recorded agreement. As a result, #20 was implemented twice (PR #60 merged, PR #70 duplicate).
- **Windows compatibility of shared tooling:**
  - the Stop hook failed with `spawnSync npm ENOENT` and reported false test failures (fixed in PR #53);
  - the integration test setup failed with `spawnSync npx ENOENT` (fixed in PR #69);
  - `core.autocrlf=true` makes local `npm run lint` fail on 77–145 unchanged files (CI unaffected).
- **Local environment wasn't documented.** New worktrees had no `node_modules` or `.env`, so the Stop hook failed and pages crashed with `DATABASE_URL is not set`. Local Postgres and a personal GitHub OAuth app were set up on 12-13.
- **Vercel previews weren't usable for manual checks:** preview deployments require Vercel team access, and new PRs' previews later failed (likely the Neon Free 10-branch limit).
- **GitHub MCP didn't connect locally** ("Authorization header is badly formatted", `GITHUB_PAT` not set); `gh` was used instead.
- **Review turnaround was sometimes over a day.**

### Claude Code workflow observations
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

### Team contribution
Facts from merged and open PRs as of 2026-12-14.

#### Togzhan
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

### Action items for next sprint
| Action | Owner | Due | Status (added at consolidation) |
|---|---|---|---|
| Record ownership changes in Slack or PLANNING.md before work starts | Both | ongoing | Proposed by Togzhan; not jointly agreed |
| Post standups on the planned dates | Both | each standup date | Proposed by Togzhan; not jointly agreed |
| Review partner PRs within 24 hours | Both | ongoing | Proposed by Togzhan; not jointly agreed |
| Merge PRs with a merge commit (no squash) to keep TDD history | Both | ongoing | Proposed by Togzhan; matches practice already in use (all PRs merged with merge commits) |
| Add a "Local setup on Windows" section to the README (Postgres, OAuth app, `.env` per worktree) | Togzhan | 12-15 | Proposed by Togzhan; not done as of 2026-12-15 |
| Merge the Windows integration-setup fix (PR #69) | Both | 12-15 | Proposed by Togzhan; not agreed. PR #69 remains open |
| Free Neon branches so Vercel previews work for new PRs | Haomiao | 12-15 | Proposed by Togzhan; not agreed. The Neon preview limit was accepted as a known limitation (`docs/project3/FINAL_AUDIT.md`); no further branch cleanup |

## Haomiao's input

Source: Haomiao's Slack retrospective, posted 2026-12-15 00:36:58 PST ([permalink](https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797323818725899)). Text lightly reformatted for Markdown; the verbatim message is in [`evidence/retrospectives/haomiao-sprint-1-slack.md`](../../project3/evidence/retrospectives/haomiao-sprint-1-slack.md).

### Sprint goal (Haomiao)
The core application and shared development infrastructure were established. The remaining Sprint 1 feature PRs (#33, #54 and #55) were subsequently integrated into main during Sprint 2.

### Contributions: implementation and PRs (Haomiao)
| Contribution (from the Slack message) | Verified GitHub evidence |
|---|---|
| Completed and merged work for #2, #3, #4, #8, #12, #15, #17 and #18 | PRs #41 (#2), #42 (#3), #43 (#4), #34 (#8), #38 (#12), #35 (#15), #44 (#17), #45 and #46 (#18), all merged 2026-12-06 |
| Application architecture, database, authentication, wallet and Rewards Optimizer | #41, #42, #43; Optimizer from HW4 (`src/lib/rewards/`) |
| security-reviewer agent (#13) and Gitleaks (#16) | #37, #39 (merged 2026-12-06) |
| Shared CI, automated testing, Claude Code hooks, `/add-feature` skill, GitHub MCP | #35, #38, #34 |
| TDD conventions, PR template and development documentation | `CLAUDE.md`, `.github/pull_request_template.md`, #45, #46 |

### Contributions: PR reviews and integration (Haomiao)
| Contribution (from the Slack message) | Verified GitHub evidence (review times UTC) |
|---|---|
| #33: reviewed `/review-pr`; found the pre-approved git command risk | Changes requested 2026-12-08T23:26Z; approved 2026-12-15T04:43Z |
| #52: reviewed Playwright MCP | Commented 2026-12-08T23:26Z; approved 2026-12-13T17:48Z |
| #54: reviewed the CPP Calculator UI | Commented 2026-12-13T17:48Z; approved 2026-12-15T04:43Z |
| #55: reviewed Card Comparison | Commented 2026-12-13T17:48Z; approved 2026-12-15T04:43Z; integrated via #71 |
| #56: recorded individual C.L.E.A.R. review evidence | Merged 2026-12-13 |
| Final review and integration of #33, #54 and #55 during Sprint 2 | Merged 2026-12-14 PST; #71 |

Also approved: #53 (2026-12-08T23:26Z).

### What went well (Haomiao)
- TDD provided clear implementation requirements and reproducible verification.
- Shared CI and security checks helped maintain consistent code quality.
- Security reviews identified actual implementation risks.
- Claude Code skills, hooks and specialized agents reduced repetitive development work.
- Independent feature branches supported parallel development.

### What could be improved (Haomiao)
- Complete sprint planning and ownership documentation earlier.
- Establish intermediate integration deadlines.
- Validate shared tooling across different operating systems earlier.
- Improve the consistency of asynchronous progress updates.

### Claude Code workflow observations (Haomiao)
AI-generated code still requires human judgment, security review and actual test execution. Reusable instructions and automated checks are valuable, but they should remain focused on practical engineering needs.

### Suggested improvements (Haomiao; proposals, not jointly agreed)
- Document progress and development decisions consistently.
- Integrate completed features earlier.
- Prioritize required deliverables and maintain a stable application baseline.

### Standups (Haomiao)
Haomiao posted no Sprint 1 standups. None have been backfilled.

## Consolidation notes (2026-12-15, by Haomiao with Claude Code)
- Replaced the blank template and its "NOT YET HELD" label with the status above, because both partners' written inputs now exist.
- Togzhan's text is kept as written, with these edits only:
  - her headings are demoted one level;
  - her duplicate title, her draft note, and her date/attendee rows (superseded by the table above) are removed;
  - the empty `Haomiao: _` placeholders and the empty Haomiao contribution table are removed (Haomiao's input is in its own section);
  - a "Status" column on her action items marks them as proposals.
- No meeting, standup or agreement has been added that did not happen.
