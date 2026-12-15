# Sprint 2 Retrospective — 2026-12-07 → 2026-12-15

> **STATUS: PARTIAL, ASYNCHRONOUS AND IN WRITING.** Haomiao's individual retrospective is complete. **Togzhan's Sprint 2 retrospective is pending:** none had been provided as of 2026-12-15, and none is assumed or written here. No synchronous retrospective meeting took place, and no action items were jointly agreed.

| Field | Value |
|---|---|
| Sprint period | 2026-12-07 → 2026-12-15 |
| Haomiao's input | ✅ Completed. Slack `p3-group2-sprint-1and2-retrospective`, posted **2026-12-15 00:37:05 PST** ([permalink](https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797323825221249)); verbatim copy: [`docs/project3/evidence/retrospectives/haomiao-sprint-2-slack.md`](../../project3/evidence/retrospectives/haomiao-sprint-2-slack.md) |
| Togzhan's input | ⏳ Pending |
| Joint discussion / agreed actions | None recorded |

The posting time comes from the Slack permalink (`p…` = Unix timestamp), converted to PST. The message is dated "December 15, 2026", which is its posting date; it reports on Sprint 2.

## Verified engineering baseline (`d502458`; `main` = `c4f55c7`, docs-only since)
- 717 passing automated tests: 598 unit, 103 integration, 16 E2E (`docs/project3/FINAL_AUDIT.md`).
- Combined statement coverage: 96.68% within the defined coverage scope.
- CI run [49465902546](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/49465902546) and production smoke run [49465902515](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/49465902515) succeeded.
- Known, accepted limitation: Vercel previews fail at the Neon Free plan's 10-branch limit.

## Haomiao's input

Source: Haomiao's Slack retrospective (see the table above). Text lightly reformatted for Markdown; the verbatim message is in the evidence file.

### Sprint goal (Haomiao)
The core engineering and production deployment goals were achieved. The application is operational, and the final submission materials have been prepared. Remaining documentation and submission requirements are being finalized.

### Contributions (Haomiao)
| Contribution (from the Slack message) | Verified GitHub evidence |
|---|---|
| #20 Welcome Bonus Tracker, per-user persistence and server-side validation | PR #60 (merged 2026-12-13) |
| #21 Annual Fee Analyzer | PR #61 (merged 2026-12-13) |
| #22 Admin catalog CRUD and authorization | PR #62 (merged 2026-12-13) |
| #23 Integration testing and coverage enforcement | PR #63 (merged 2026-12-13) |
| #24 Playwright E2E and CI integration | PRs #64, #67 (merged 2026-12-13) |
| #25 Automated Claude Code PR review workflow | PR #65 (merged 2026-12-13); verified on PR #68 (closed, diagnostic only) |
| #26 Production deployment and smoke verification | PR #66 (merged 2026-12-13); smoke run 49465902515 |
| #28 README, architecture diagrams, documentation | PR #58 (merged 2026-12-14 PST); final links in the PR that adds this file |
| #30 Presentation, both videos, individual reflection, submission preparation | PRs #59, #72; links in `docs/project3/SHOWCASE_SUBMISSION.md` (the reflection is kept private and not linked in the repository) |
| Reviewed and integrated #33, #54, #55 | Approvals 2026-12-15T04:43Z (UTC); #55 landed via PR #71 with its history preserved |
| Final engineering audit and technical blog | PR #72 (merged 2026-12-14 21:25 PST); [Medium article](https://medium.com/@stone.haomiao.shi/building-cardwise-with-claude-code-from-ai-assisted-development-to-production-7df089e93776) |

### What went well (Haomiao)
- The verified engineering baseline passed 717 automated tests: 598 unit, 103 integration and 16 E2E.
- Combined statement coverage reached 96.68% within the defined coverage scope.
- Production deployment and smoke verification succeeded.
- TDD and security reviews helped identify authorization, concurrency and input-validation concerns.
- The technical blog, presentation and demonstration videos were prepared before the final submission deadline.

### What could be improved (Haomiao)
- Allow more time for integration and final verification.
- Establish an earlier feature freeze to reduce late-stage changes.
- Account for external infrastructure limitations, including Neon database branch quotas.
- Keep documentation and collaboration records updated throughout development rather than consolidating them near submission.

### Claude Code observations (Haomiao)
Claude Code accelerated implementation, testing and documentation. However, reviewing generated code, resolving integration issues and verifying deployment results still required substantial engineering effort. AI is most effective when combined with clear requirements, automated verification and human judgment.

### Suggested improvements for future projects (Haomiao; proposals, not jointly agreed)
- Establish a clear feature-freeze deadline.
- Prioritize required functionality over optional enhancements.
- Maintain a verified production baseline during final delivery.
- Track non-blocking improvements separately from submission requirements.

### Current priority (Haomiao)
Complete the remaining submission requirements while preserving the verified production baseline. Additional enhancements can remain separate from the final delivery.

## Togzhan's input

_Pending. Not provided as of 2026-12-15. To be added only by Togzhan._

## Team-level requirements (#19), as of 2026-12-15
| Requirement | Status |
|---|---|
| Sprint 2 planning record | Not recorded (`PLANNING.md` is unfilled; ownership in #57 remains PROPOSED) |
| ≥ 3 standups per partner | Not recorded for either partner (`STANDUPS.md` is unfilled) |
| Retrospective by both partners | Partial: Haomiao ✅, Togzhan ⏳ |
