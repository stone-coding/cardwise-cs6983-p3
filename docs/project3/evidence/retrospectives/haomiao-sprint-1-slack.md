# Evidence: Haomiao's Sprint 1 retrospective (Slack, verbatim)

| Field | Value |
|---|---|
| Author | Haomiao (Stone) Shi |
| Channel | `p3-group2-sprint-1and2-retrospective` |
| Posted | 2026-12-15 00:36:58 PST (from the permalink timestamp `p1797323818725899`) |
| Permalink | https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797323818725899 |
| Period reported on | Sprint 1 (2026-11-25 → 2026-12-06) |
| Used in | [`docs/sprints/sprint-1/RETROSPECTIVE.md`](../../../sprints/sprint-1/RETROSPECTIVE.md), "Haomiao's input" |

The message below is the author's final edited version, copied exactly as supplied, including its punctuation. Only this project message is archived; no other channel content is included.

```text
Sprint 1 Retrospective — Haomiao (Stone) Shi

Date: December 15, 2026 (asynchronous)

Sprint goal:
The core application and shared development infrastructure were established. The remaining Sprint 1 feature PRs (#33, #54, and #55) were subsequently integrated into main during Sprint 2.

My contributions — implementation and PRs:

• Completed and merged work associated with issues #2, #3, #4, #8, #12, #15, #17, and #18..
• Established the application architecture, database, authentication, wallet, and Rewards Optimizer..
• Implemented the security-reviewer agent (#13) and Gitleaks integration (#16)..
• Established shared CI infrastructure, automated testing, Claude Code hooks, the /add-feature skill, and GitHub MCP..
• Established TDD conventions, PR templates, and development documentation..
My contributions — PR reviews and integration:

• PR #33: Reviewed the /review-pr skill and identified security concerns involving pre-approved Git commands..
• PR #52: Reviewed the Playwright MCP integration..
• PR #54: Reviewed the Travel Points CPP Calculator UI..
• PR #55: Reviewed the Card Comparison module..
• PR #56: Documented my individual C.L.E.A.R. review evidence during the subsequent review period..
• Completed the final review and integration of PRs #33, #54, and #55 during Sprint 2..
What went well:

• TDD provided clear implementation requirements and reproducible verification..
• Shared CI and security checks helped maintain consistent code quality..
• Security reviews identified actual implementation risks..
• Claude Code skills, hooks, and specialized agents reduced repetitive development work..
• Independent feature branches supported parallel development..
What could be improved:

• Complete sprint planning and ownership documentation earlier..
• Establish intermediate integration deadlines..
• Validate shared tooling across different operating systems earlier..
• Improve the consistency of asynchronous progress updates..
Claude Code workflow observations:
AI-generated code still requires human judgment, security review, and actual test execution. Reusable instructions and automated checks are valuable, but they should remain focused on practical engineering needs.

Suggested improvements:

• Document progress and development decisions consistently..
• Integrate completed features earlier..
• Prioritize required deliverables and maintain a stable application baseline..
GitHub evidence:
https://github.com/stone-coding/cardwise-cs6983-p3/pulls?q=is%3Apr+author%3Astone-coding

https://github.com/stone-coding/cardwise-cs6983-p3/pulls?q=is%3Apr+reviewed-by%3Astone-coding
```
