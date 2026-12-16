# Sprint 2 Retrospective — 2026-12-07 → 2026-12-15

> **STATUS: ASYNCHRONOUS AND IN WRITING (updated 2026-12-15).** Both partners' individual retrospectives are complete: Haomiao's (Slack, 2026-12-15 00:37:05 PST) and Togzhan's (Slack, 2026-12-15 19:48:03 PST). No synchronous retrospective meeting took place, and no action items were jointly agreed.

| Field | Value |
|---|---|
| Sprint period | 2026-12-07 → 2026-12-15 |
| Haomiao's input | ✅ Completed. Slack `p3-group2-sprint-1and2-retrospective`, posted **2026-12-15 00:37:05 PST** ([permalink](https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797323825221249)); verbatim copy: [`docs/project3/evidence/retrospectives/haomiao-sprint-2-slack.md`](../../project3/evidence/retrospectives/haomiao-sprint-2-slack.md) |
| Togzhan's input | ✅ Completed. Slack `p3-group2-sprint-1and2-retrospective`, posted **2026-12-15 19:48:03 PST** ([permalink](https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797392883151409)); verbatim copy: [`docs/project3/evidence/retrospectives/togzhan-sprint-2-slack.md`](../../project3/evidence/retrospectives/togzhan-sprint-2-slack.md) |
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

Source: Togzhan's Slack retrospective (see the table above). The words are unchanged. Only the formatting differs: section titles are in bold so they render as headings. The verbatim message is in [`togzhan-sprint-2-slack.md`](../../project3/evidence/retrospectives/togzhan-sprint-2-slack.md).

Togzhan — Sprint 2 retrospective (async, written 2026-12-15)

**What I worked on**

* #24 E2E for /compare and /cpp (PR #75), plus two fixes needed to run E2E on Windows (npx in global setup, UTC in the sign-in fixture)
* #20 follow-up: ported #70's input hardening to /tracker with TDD and two security reviews (PR #73)
* Windows integration-test setup fix (PR #69) and README “Local setup on Windows” (#28, PR #78)
* #27 UI polish (PR #79): consistent nav, contrast, focus styles, 404/403 pages, 375px E2E checks
* My part of the blog post (#29); reviews of #57, #58, #59 with /review-pr + C.L.E.A.R.

**What went well**

* Tests caught real problems: while doing UI polish, Haomiao’s existing E2E test caught a regression I introduced (/admin returned 200 instead of 403), and we fixed it before merge.
* Time-boxing #27 worked: the audit found 16 gaps, I picked the ~10 highest-value ones for a 2-hour box and listed the rest as follow-ups instead of trying to do everything.
* Writing the Windows README section paid off immediately: the problems it describes (every worktree needs its own npm install, new migrations need prisma migrate deploy) happened to me the same day.
* Batch agent review: running /review-pr on four PRs in parallel and simulating merges with git merge-tree let us merge everything with no conflicts.

**What was difficult**

* Ownership: issues assigned to me (#20, #22, #23, #24) were reassigned and partly merged (#60) without discussion, so my tracker work in #70 was duplicated and had to be closed and ported.
* No partner review at the end: my last five PRs (#69, #73, #75, #78, #79) were merged after an agent /review-pr review only, recorded openly in each PR, instead of a human review as the DoD expects.
* The Vercel preview failed on every PR from #73 on and nobody with Vercel access fixed it, so the “preview checked” DoD item couldn’t be met.
* Local environment friction on Windows: partly installed node_modules, an out-of-date local database, CRLF line endings failing lint.
* Not all #79 commits followed strict TDD: some UI commits were tested after the change.

**What I learned**

* Hooks enforce rules that permission allowlists can’t (the git-options hook after git show --output slipped through settings.json).
* A RED test that unexpectedly passes means the test is wrong or the feature already exists, so check it before writing code.
* Honest AI disclosure matters: the agent review found that a PR body still named a human reviewer who hadn’t reviewed, and we fixed it.
* Keep an eye on Claude Code’s mode: auto mode can run merges or closes without asking, so I switch to manual for anything that changes GitHub.

**Action items**

1. Agree on issue ownership at sprint planning and don’t reassign without asking.
2. Set a review deadline (e.g., 24 hours) so PRs don’t pile up before the deadline.
3. Fix a broken deploy/preview as soon as it fails, and give both partners access to Vercel.

## Team-level requirements (#19), as of 2026-12-15
| Requirement | Status |
|---|---|
| Sprint 2 planning record | Not recorded (`PLANNING.md` is unfilled; ownership in #57 remains PROPOSED) |
| ≥ 3 standups per partner | Togzhan 3 (2026-12-14, 2026-12-15 morning and evening; Slack links in [`STANDUPS.md`](STANDUPS.md)); Haomiao 0. Met for Togzhan, not at the team level |
| Retrospective by both partners | Done: Haomiao ✅, Togzhan ✅ (written and asynchronous; no joint meeting) |
