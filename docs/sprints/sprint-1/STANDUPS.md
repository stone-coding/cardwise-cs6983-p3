# Sprint 1 Async Standups

**Requirement:** at least 3 standups per partner this sprint. Each partner writes **their own** entry on or near each date. Entries are never pre-filled or written on someone else's behalf. Link commits, PRs, and issues.

**Format:**
- **Done since last:** what you finished
- **Next:** what you plan to do
- **Blockers:** anything in your way
- **Claude Code note** (optional): a skill, hook, agent, or MCP you used

## Standup — 2026-11-27 (proposed date)

### Haomiao
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

### Togzhan
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

## Standup — 2026-11-30 (proposed date)

### Haomiao
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

### Togzhan
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

## Standup — 2026-12-03 (proposed date)

### Haomiao
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

### Togzhan
- Posted (actual date/time):
- Done since last:
- Next:
- Blockers:
- Links:

## Togzhan's standups (as posted in Slack)

These were not posted on the proposed dates above, so they are listed separately by Togzhan's own standup date.

### Standup — 2026-11-25 (Togzhan)
- Done since last:
  - Set up Claude Code on Windows and created a separate worktree/branch feat/6-cpp-calculator for issue #6
  - Explore: read the existing money-handling code before writing anything
  - Plan Mode: reviewed Claude’s plan and made two changes — the verdict is a 3-value enum(POINTS_BETTER / CASH_BETTER / EQUAL) instead of a boolean, and baseline values must round to at least 0.01
  - Built calculateCpp with strict TDD: 3 RED → GREEN → REFACTOR cycles (CPP formula, input validation,baseline comparison)
  - Annotated session log (docs/hw4/issue-6/NOTES.md + session exports + test output for each step), HW4 reflection
  - Opened PR #32
- Next:
  - Partner review and merge of PR #32 (no squash, to keep the TDD commits)
  - Pick my next Sprint 1 tasks (#9 /review-pr skill, #10 Playwright MCP)
- Blockers:
  - None. Still getting used to Claude Code’s pace; a second chat for plain-language explanations helps
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1796627498452099

### Standup — 2026-12-06 (Togzhan)
- Done since last:
  - #9: built the /review-pr skill (v1 → v2) — reviews a PR against our DoD and posts one advisory comment.Added the C.L.E.A.R. definition from the Week 11 lecture to DoD §4. Ran it on PR #33 and PR #52,fixed the problems found in v2 (CHANGELOG.md), and verified v2 on PR #33. PR #33
  - #10: added Playwright MCP to the shared .mcp.json (next to GitHub MCP, pinned version) and wrote the setupguide in mcp.md. Browser check of the Rewards Optimizer found an accessibility issue: the amount fieldis not marked invalid on error. PR #52
  - #12: fixed the Stop hook on Windows — it couldn’t start npm and blocked every turn with a false”tests failing”. PR #53
  - Merged main into the #9 branch and resolved conflicts; CI now runs on PR #33
  - Submitted HW5
- Next:
  - Haomiao: review and merge PR #33, #52, #53, and run /review-pr once (last open criterion of #9)
  - Add the /review-pr line to the extensibility section of CLAUDE.md
  - Open an issue for the accessibility finding (mark the amount input invalid and link it to the error message)
- Blockers:
  - Waiting for partner review on 3 PRs
  - On Windows the Stop hook gives false blocks until #53 is merged
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1796627518613039

### Standup — 2026-12-12 (Togzhan)
- Done since last:
  - #9: addressed Haomiao’s review on PR #33. Removed git from the skill’s allowed-tools, scoped Read, added an untrusted-input rule and a provenance check (v2.1). Live test showed settings.json still allowed git show --output, so I added a PreToolUse hook protect-git-options.mjs with TDD (2 RED rounds → GREEN). Re-ran security-reviewer, fixed the High bypasses and fail-open, listed the rest as known limitations. PR #33
  - #10: fixed the doc findings on PR #52 (where the check really ran, Node 20+, security notes) and added --isolated to .mcp.json. PR #52
  - #6: /cpp page. parseCppInput with TDD (RED → GREEN → REFACTOR to a neutral parseDecimal2), server-side GET form, Assumptions box, loading/error, dashboard link. Draft PR #54, CI green
  - #5: Card Comparison. compareCards with 4 TDD cycles + REFACTOR; fixed cycle-3 tests that passed vacuously before committing RED. /compare page, security-reviewer Medium fixed with access tests. Draft PR #55
  - #7: #5 and #6 built in parallel worktrees (cardwise-5, cardwise-6ui)
- Next:
  - Manual checklist for #54 and #55 on the Vercel preview, then mark them ready for review
  - Sprint 1 retrospective together (#1)
- Blockers:
  - No access to Vercel preview deployments (access request sent)
  - No local database/.env, so I can’t run the app locally (resolved 2026-12-13: local Postgres set up and app run locally)
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1797177793508449

## Posting times (added at consolidation, 2026-12-15)

Decoded from each Slack permalink's message timestamp (`p…` = Unix time), shown in PST. The entry headings above give the date each standup reports on; the table shows when it was actually posted.

| Standup | Reported date | Actually posted (PST) | Permalink |
|---|---|---|---|
| Togzhan 1 | 2026-11-25 | 2026-12-06 23:11:38 | `p1796627498452099` |
| Togzhan 2 | 2026-12-06 | 2026-12-06 23:11:58 | `p1796627518613039` |
| Togzhan 3 | 2026-12-12 | 2026-12-13 08:03:13 | `p1797177793508449` |

**Correction (2026-12-15):** the 2026-12-12 standup was first recorded with the permalink `p1797318140977189` (posted 2026-12-14 23:02:20 PST). That message is Togzhan's 2026-12-14 standup, which is now in [`sprint-2/STANDUPS.md`](../sprint-2/STANDUPS.md). Togzhan confirmed that `p1797177793508449` is the 12-12 standup, so the link and the posting time above were corrected. The standup text is unchanged.

**Haomiao:** posted no Sprint 1 standups. The template entries above stay blank and have not been backfilled. A reconstructed activity summary, clearly labelled and **not** a standup, is at the end of this file.

**Requirement status:** at least 3 standups per partner. Togzhan: 3 recorded. Haomiao: 0. Not met at the team level.

## Haomiao: reconstructed activity summaries (compiled 2026-12-15; NOT standups)

> These are **retrospective summaries compiled on 2026-12-15**, not standups posted at the time. Each one summarises a day on which Haomiao's work is recorded in timestamped GitHub evidence (commits, PRs and his own comments). "Next" and "Blockers" are filled in only where a record from that day states them; otherwise they say "not recorded at the time". They do not satisfy the "standup posted on or near the date" requirement.

### 2026-11-25 (reconstructed)
- **Contemporaneous evidence:** commit `7d763d6` (18:57 PST)
- **Done:** added the Project 3 master plan, rubric tracker, Definition of Done, evidence index, sprint templates and PR template; proposed ownership in `TEAM_RESPONSIBILITIES.md`
- **Next:** not recorded at the time (the plan proposed a planning meeting for 2026-11-25; none took place)
- **Blockers:** not recorded at the time

### 2026-12-02 (reconstructed)
- **Contemporaneous evidence:** commits `1e7aebb`–`b44c2a4` (09:20–09:53 PST); [#21 implementation update](https://github.com/stone-coding/cardwise-cs6983-p3/issues/21#issuecomment-7353838550) (09:59 PST)
- **Done:** wallet service with TDD (`8761956` RED → `637bbf8` GREEN → `661226c` REFACTOR, #4); `/add-feature` skill v1 → v2 (#8); GitHub MCP (#10); Annual Fee Analyzer pure logic (`6c881ed` → `85b1905` → `9b86e2f`, #21)
- **Next (stated in the #21 update):** card annual fees from the catalog (#2) and the UI
- **Blockers:** none recorded; the #21 UI depended on #2

### 2026-12-06 (reconstructed)
- **Contemporaneous evidence:** PRs #34–#51 opened and merged (09:03–12:30 PST); [#17 closure](https://github.com/stone-coding/cardwise-cs6983-p3/issues/17#issuecomment-7463635348) (11:42 PST); [#47 closure](https://github.com/stone-coding/cardwise-cs6983-p3/issues/47#issuecomment-7464414976) (12:31 PST)
- **Done:** CI (#35), Gitleaks (#39), `security-reviewer` agent (#37), hooks (#38), database (#41), auth (#42), wallet (#43), Vercel deploy (#44), CLAUDE.md docs (#45, #46), Privacy/Terms (#49), Google OAuth (#50, #51)
- **Next:** not recorded at the time
- **Blockers (stated in the #47 closure):** intermittent post-redeploy `OAuthAccountNotLinked`, documented and not claimed fixed
