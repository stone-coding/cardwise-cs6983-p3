# Sprint 1 Planning — 2026-11-25 → 2026-12-06

> **STATUS: NO PLANNING MEETING WAS HELD.** This page is a **retrospective summary compiled on 2026-12-15** from records that existed during the sprint: the Sprint 1 milestone, `docs/project3/TEAM_RESPONSIBILITIES.md`, the issues and the merged PRs. It is not a meeting record. No date, attendee list or decision below was agreed at a meeting, and the proposed ownership was never confirmed by both partners. The approval table in `TEAM_RESPONSIBILITIES.md` is blank.

- **Milestone:** [Sprint 1 — Foundation & Core Features](https://github.com/stone-coding/cardwise-cs6983-p3/milestone/1) (due 2026-12-06; still labelled "PROPOSED (pending team confirmation)")
- **Planning sources written before the sprint:** `docs/project3/MASTER_PLAN.md` and `TEAM_RESPONSIBILITIES.md` (both added in `7d763d6`, 2026-11-25 18:57 PST, by Haomiao)

## Meeting record
| Field | Value |
|---|---|
| Date / time (actual) | None: no meeting held |
| Attendees | None |
| Recorded by | Not applicable. Summary compiled 2026-12-15 by Haomiao with Claude Code |

## Sprint goal (as proposed in the milestone, not agreed at a meeting)
Production foundation (DB, auth, wallet, catalog), Modules 1–3 with TDD, and shared Claude Code tooling: the `/add-feature` and `/review-pr` skills, GitHub and Playwright MCP, hooks, sub-agents, initial CI, worktrees, the first writer/reviewer PR, and a preview deploy.

## Proposed ownership vs actual outcome
"Proposed owner" comes from `TEAM_RESPONSIBILITIES.md` (PROPOSED, never approved). "Actual" is who authored the merged work, from GitHub. Merge dates are PST.

| Issue | Proposed owner | Actual (PR, merge date) | By the 12-06 deadline? |
|---|---|---|---|
| #1 Planning, standups, retro | Both | See `STANDUPS.md` and `RETROSPECTIVE.md` | Partial |
| #2 Prisma/Postgres + seed | Haomiao | Haomiao, #41 (12-06) | Yes |
| #3 Auth.js + RBAC guards | Haomiao | Haomiao, #42 (12-06) | Yes |
| #4 Wallet + Optimizer | Haomiao | Haomiao, #43 (12-06) | Yes |
| #5 Card Comparison | Togzhan | Togzhan, #55 (12-14, via #71) | No: integrated in Sprint 2 |
| #6 CPP Calculator | Togzhan | Togzhan, #32 logic (11-25), #54 page (12-14) | Logic yes; page in Sprint 2 |
| #7 Parallel worktrees (#5 ∥ #6) | Togzhan | Togzhan; evidence in `worktrees.md` | Branches created 12-12; merged in Sprint 2 |
| #8 `/add-feature` skill | Haomiao | Haomiao, #34 (12-06) | Yes |
| #9 `/review-pr` skill | Togzhan | Togzhan, #33 (12-14) | No: integrated in Sprint 2 |
| #10 MCP | GitHub: Haomiao; Playwright: Togzhan | GitHub MCP: Haomiao, #34 (12-06); Playwright MCP: Togzhan, #52 (12-13) | GitHub yes; Playwright in Sprint 2 |
| #12 Hooks | Haomiao (Togzhan pairs on the Stop hook) | Haomiao, #38 (12-06); Windows fix: Togzhan, #53 (12-08) | Yes; fix in Sprint 2 |
| #13 Sub-agents | Togzhan | Haomiao, #37 `security-reviewer` (12-06) | Yes (by the other partner) |
| #14 Writer/reviewer PRs | Both | Reviews on #33 and #52–#55 (Haomiao) and #57–#59 (Togzhan) | No: completed in Sprint 2 |
| #15 CI workflow | Haomiao | Haomiao, #35 (12-06) | Yes |
| #16 Gitleaks | Togzhan | Haomiao, #39 (12-06) | Yes (by the other partner) |
| #17 Vercel preview | Haomiao | Haomiao, #44 (12-06) | Yes |
| #18 CLAUDE.md / memory | Both | Haomiao, #45 and #46 (12-06) | Yes |
| #47 Google OAuth, #48 Privacy/Terms (added during the sprint) | — | Haomiao, #50, #51 and #49 (12-06) | Yes |

## Decisions
No decisions were recorded at a meeting. Dates and ownership stayed proposals. Haomiao approved revised issue acceptance criteria in issue comments on 2026-12-06, for example on [#3](https://github.com/stone-coding/cardwise-cs6983-p3/issues/3#issuecomment-7461284674).

## Risks and blockers (as recorded at the time)
- An intermittent post-redeploy `OAuthAccountNotLinked` error was documented and not claimed fixed ([#47 comment](https://github.com/stone-coding/cardwise-cs6983-p3/issues/47#issuecomment-7464414976), 2026-12-06 12:31 PST).
- Togzhan's standups (`STANDUPS.md`) record waiting on partner review and the Windows Stop-hook failure.
