# Sprint 2 Async Standups

**Requirement:** at least 3 standups per partner this sprint. Each partner writes **their own** entry on or near each date. Entries are never pre-filled or written on someone else's behalf. Link commits, PRs, and issues.

**Format:**
- **Done since last:** what you finished
- **Next:** what you plan to do
- **Blockers:** anything in your way
- **Claude Code note** (optional): a skill, hook, agent, or MCP you used

## Standup — 2026-12-09 (proposed date)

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

## Standup — 2026-12-11 (proposed date)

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

## Standup — 2026-12-13 (proposed date)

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

## Status (updated 2026-12-15)

Neither partner posted a standup on the proposed dates above.

- **Togzhan:** posted 3 Sprint 2 standups, listed below (2026-12-14, 2026-12-15 morning, 2026-12-15 evening). Her standup for 2026-12-12 also falls in this sprint's period. It was posted 2026-12-13 08:03 PST (an earlier version of this note said 2026-12-14 23:02, which was the wrong permalink; see the correction note in sprint-1) and is recorded in [`sprint-1/STANDUPS.md`](../sprint-1/STANDUPS.md), where she filed it.
- **Haomiao:** posted no Sprint 2 standups.

**Requirement (≥3 per partner):** met for Togzhan; not met for Haomiao, so not met at the team level.

## Togzhan's standups (as posted)

Copied verbatim from Togzhan's messages. Only the bullet characters were changed to Markdown list items.

### Standup — 2026-12-14 (Togzhan)
- Posted (actual date/time): 2026-12-14 23:02:20 PST (Slack)
- Done (since 12-06)
  - #9 /review-pr: fixed both blocking findings on PR #33 (v2.1). Testing showed settings.json still allowed git show --output, so I added a PreToolUse hook protect-git-options.mjs with TDD (2 RED rounds -> GREEN), re-ran security-reviewer and fixed the High bypasses.
  - #10: fixed the doc findings on PR #52 and added --isolated (merged).
  - #6 /cpp page: parseCppInput with RED -> GREEN -> REFACTOR, server-side GET form, manual check with screenshots. PR #54, ready for review.
  - #5 Card Comparison: 4 TDD cycles + REFACTOR, /compare page, security-reviewer Medium fixed with access tests, manual check. PR #55, ready for review.
  - #7: #5 and #6 built in parallel worktrees, evidence in worktrees.md.
  - #20: built the tracker in parallel in PR #70 (6 TDD cycles, 96 integration tests) before I saw it was reassigned and merged as #60.
  - Ported #70's security hardening into /tracker: card numbers with any separators (Luhn), invisible characters, card id format. 2 TDD cycles + 2 security reviews. PR #73, ready for review.
  - Fixed integration test setup on Windows (npx): PR #69.
  - Set up local Postgres + my own GitHub OAuth app, so I can run the app and integration tests locally.
  - #14: reviewed #57, #58, #59 with /review-pr + my own C.L.E.A.R. review (approved #58, requested changes on #57 and #59).
- Next
  - Merge #33, #54, #55, #73 after review (merge commit, no squash); close #70
  - E2E tests for /compare and /cpp; Windows setup section for the README
  - Sprint 1 retro, my reflection, blog post (#29)
- Blockers
  - Waiting for review of #33, #54, #55, #69, #73
  - Vercel previews fail on new PRs (likely the Neon branch limit)
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1797318140977189

### Standup — 2026-12-15, morning (Togzhan)
- Posted (actual date/time): 2026-12-15 01:11:15 PST (Slack)
- Done
  - #33, #54 and #55 merged (thanks for the reviews!): /review-pr skill + git-options hook, /cpp page, /compare page
  - #24: E2E tests for /compare and /cpp (7 new tests, 23 passed locally), PR opened. Also fixed two things needed to run E2E on Windows: npx in the E2E global setup, and the sign-in fixture writing local time instead of UTC (every fixture session looked expired on a non-UTC Postgres). CI unchanged
  - #1: my Sprint 1 standups and retro draft in PR #74
  - #29: first draft of the blog post (your section on platform/CI/deploy is left for you)
- Next
  - Close #70 as a duplicate of #60
  - README: “Local setup on Windows” section
  - My reflection, video segment, Sprint 2 standups in the repo
- Blockers
  - Waiting for review: #69, #73, #74, and the E2E PR
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1797325875321209

### Standup — 2026-12-15, evening (Togzhan)
- Posted (actual date/time): 2026-12-15 19:32:17 PST (Slack)
- Standup 12/15 (evening)
- Done: merged my PRs #69, #73, #75, #78, #79 (agent /review-pr review on each since partner review wasn't available); closed #7, #9, #14 with evidence comments.
- Next: Sprint 2 standups + evidence docs PR, reflection, my video segment.
- Blockers: Vercel preview fails on every PR (deployment, not code), needs a look from whoever has Vercel access.
- Links: https://aicodingneusj.slack.com/archives/D0C5PKXH269/p1797391937592659

## Haomiao: reconstructed activity summaries (compiled 2026-12-15; NOT standups)

> These are **retrospective summaries compiled on 2026-12-15**, not standups posted at the time. Each one summarises a day on which Haomiao's work is recorded in timestamped GitHub evidence. "Next" and "Blockers" are filled in only where a record from that day states them. They do not satisfy the "standup posted on or near the date" requirement.

### 2026-12-08 (reconstructed)
- **Contemporaneous evidence:** reviews on #33 (changes requested), #52 (commented) and #53 (approved) at 15:26 PST; [follow-up comments](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7535112812) on #33, #52 and #53 (15:52 PST); commit `b9294bf` (15:54 PST)
- **Done:** reviewed Togzhan's #33, #52 and #53 (found the pre-approved git command risk in #33); recorded the human-verified C.L.E.A.R. definition (#14)
- **Next:** not recorded at the time (the #33 review asked Togzhan for changes)
- **Blockers:** not recorded at the time

### 2026-12-13 (reconstructed)
- **Contemporaneous evidence:** PRs #56–#68 opened (09:51–12:54 PST); [security-reviewer reports](https://github.com/stone-coding/cardwise-cs6983-p3/pull/60#issuecomment-7679494595) (12:09 PST); DoD exception comments on #60–#67 (12:11–12:41 PST); [#68 closing note](https://github.com/stone-coding/cardwise-cs6983-p3/pull/68#issuecomment-7680284667) (13:01 PST)
- **Done:** Welcome Bonus Tracker (#60), Annual Fee Analyzer page (#61), admin catalog (#62), coverage gate (#63), Playwright E2E (#64, #67), AI review stage (#65), `/api/health` + production smoke (#66)
- **Next:** not recorded at the time
- **Blockers (recorded that day):** Vercel previews failing at the Neon 10-branch limit (`evidence/vercel-previews.md`); AI review failing with "Invalid API key" (#68)

### 2026-12-14 (reconstructed)
- **Contemporaneous evidence:** approvals of #33, #54 and #55 (20:43 PST); PR #71 opened (20:45 PST); PR #72 opened and merged (21:23–21:25 PST); commits `2b2d85a` (20:16 PST) and `78ea536` (20:54 PST)
- **Done:** final review and integration of Togzhan's #33, #54 and #55 (#55 via #71); final engineering audit at baseline `d502458` (#72)
- **Next (stated in `FINAL_AUDIT.md`, #72):** the human-only deliverables: video, blog, reflections and showcase submission
- **Blockers:** the Neon preview limit, accepted as a known limitation in #72
