# Sprint 2 Planning — 2026-12-07 → 2026-12-15

> **STATUS: NO PLANNING MEETING WAS HELD.** This page is a **retrospective summary compiled on 2026-12-15** from the Sprint 2 milestone, the ownership record merged in PR #57, the issues and the merged PRs. It is not a meeting record. The ownership table was written by Haomiao and **disputed by Togzhan**; it was never mutually agreed.

- **Milestone:** [Sprint 2 — Production & Final Delivery](https://github.com/stone-coding/cardwise-cs6983-p3/milestone/2) (due 2026-12-15; still labelled "PROPOSED (pending team confirmation)")

## Meeting record
| Field | Value |
|---|---|
| Date / time (actual) | None: no meeting held |
| Attendees | None |
| Recorded by | Not applicable. Summary compiled 2026-12-15 by Haomiao with Claude Code |

## Sprint goal (as proposed in the milestone, not agreed at a meeting)
Complete Modules 4–5, the admin catalog, full RBAC, all 8 CI/CD stages green, 4+ security gates, E2E + 70% coverage, production deploy, and all final deliverables.

## Ownership as recorded in PR #57 (disputed)
Written by Haomiao on 2026-12-13 and merged on 2026-12-14 PST. On 2026-12-15 (03:43 UTC), Togzhan requested changes on #57: she disagreed with the reassignment of #20, #22, #23 and #24 without being asked. The PR was merged over that objection (a recorded DoD exception). The table below is kept as it was merged; only its "Owner" column heading is corrected to say it was not agreed.

| Issue | Owner (recorded by Haomiao; not agreed) | Estimate | Notes |
|---|---|---|---|
| #19 Sprint 2 planning, standups, retrospective | Haomiao (records); both (authors) | — | Each partner writes their own standups and retrospective input |
| #20 Module 4: Welcome Bonus Tracker | Haomiao | — | Reassigned from the proposed Togzhan ownership (see `TEAM_RESPONSIBILITIES.md`) |
| #21 Module 5: Annual Fee Analyzer | Haomiao | — | Continues the RED/GREEN/REFACTOR slice `6c881ed` → `85b1905` → `9b86e2f` |
| #22 Admin catalog CRUD | Haomiao | — | Reassigned from the proposed Togzhan ownership |
| #23 Integration tests + ≥70% coverage gate | Haomiao | — | Reassigned from the proposed Togzhan ownership |
| #24 Playwright E2E + CI stage | Haomiao | — | Reassigned from the proposed Togzhan ownership |
| #25 AI PR review CI stage | Haomiao | — | Needs an `ANTHROPIC_API_KEY` repository secret (human action) |
| #26 Production deploy, all 8 CI/CD stages | Haomiao | — | |
| #27 UI polish, dashboard, accessibility | Togzhan | — | |
| #28 README, Mermaid, setup/env/testing/deploy docs | Haomiao | — | Partner walkthrough of the README is part of its acceptance criteria |
| #29 Technical blog post (pair) | Togzhan | — | Both partners contribute content |
| #30 Video demo, reflections, showcase submission | Haomiao (coordination) | — | Narration and reflections are written by each partner |

Sprint 1 items still open at the start of Sprint 2 stay with their owners: #5, #6, #7 and #9 (Togzhan). #33, #54 and #55 are open PRs.

## Planned vs actual outcome (from GitHub; dates PST)
| Issue | Actual |
|---|---|
| #19 Records | Partial: see `STANDUPS.md` and `RETROSPECTIVE.md` |
| #20 Bonus Tracker | Haomiao, #60 (12-13). Togzhan built a parallel version in #70 (closed as a duplicate) and opened hardening PR #73 (open) |
| #21 Annual Fee Analyzer | Haomiao, #61 (12-13) |
| #22 Admin catalog | Haomiao, #62 (12-13) |
| #23 Coverage gate | Haomiao, #63 (12-13) |
| #24 E2E | Haomiao, #64 and #67 (12-13). Togzhan opened #75 (Comparison/CPP E2E, open) |
| #25 AI review | Haomiao, #65 (12-13); verified on #68 |
| #26 Production + smoke | Haomiao, #66 (12-13) |
| #27 UI polish | No PR. The current UI was checked against the acceptance criteria on 2026-12-14; Lighthouse not evidenced |
| #28 README | Haomiao, #58 (12-14), #76 (12-15) |
| #29 Blog | Written and published by Haomiao on Medium (12-14); no text from Togzhan |
| #30 Final deliverables | Haomiao: #59, #72, #76, slides, both videos, own reflection |
| #31 Bonus | Not started |
| Sprint 1 carry-overs | #33, #54, #55 reviewed by Haomiao and merged 12-14 (#55 via #71) |

## Decisions
No decisions were recorded at a meeting. The ownership split above remained disputed.

## Risks and blockers (as recorded at the time)
- Vercel previews blocked by the Neon Free 10-branch limit (`docs/project3/evidence/vercel-previews.md`, 2026-12-13); later accepted as a known limitation (`FINAL_AUDIT.md`).
- AI review failing with "Invalid API key" until the secret was replaced ([#68](https://github.com/stone-coding/cardwise-cs6983-p3/pull/68), 2026-12-13).
- PRs #60–#67 merged before partner review: recorded DoD exceptions in each PR (2026-12-13).
