# Evidence: Togzhan's Sprint 2 retrospective (Slack, verbatim)

| Field | Value |
|---|---|
| Author | Togzhan Usseiin |
| Channel | `p3-group2-sprint-1and2-retrospective` |
| Posted | 2026-12-15 19:48:03 PST (from the permalink timestamp `p1797392883151409`) |
| Permalink | https://aicodingneusj.slack.com/archives/C0CS3HFJ3DL/p1797392883151409 |
| Period reported on | Sprint 2 (2026-12-07 → 2026-12-15) |
| Used in | [`docs/sprints/sprint-2/RETROSPECTIVE.md`](../../../sprints/sprint-2/RETROSPECTIVE.md), "Togzhan's input" |

The message below is copied exactly as supplied by the author, including its punctuation. Only this project message is archived; no other channel content is included.

```text
Togzhan — Sprint 2 retrospective (async, written 2026-12-15)
What I worked on

* #24 E2E for /compare and /cpp (PR #75), plus two fixes needed to run E2E on Windows (npx in global setup, UTC in the sign-in fixture)
* #20 follow-up: ported #70's input hardening to /tracker with TDD and two security reviews (PR #73)
* Windows integration-test setup fix (PR #69) and README “Local setup on Windows” (#28, PR #78)
* #27 UI polish (PR #79): consistent nav, contrast, focus styles, 404/403 pages, 375px E2E checks
* My part of the blog post (#29); reviews of #57, #58, #59 with /review-pr + C.L.E.A.R.


What went well

* Tests caught real problems: while doing UI polish, Haomiao’s existing E2E test caught a regression I introduced (/admin returned 200 instead of 403), and we fixed it before merge.
* Time-boxing #27 worked: the audit found 16 gaps, I picked the ~10 highest-value ones for a 2-hour box and listed the rest as follow-ups instead of trying to do everything.
* Writing the Windows README section paid off immediately: the problems it describes (every worktree needs its own npm install, new migrations need prisma migrate deploy) happened to me the same day.
* Batch agent review: running /review-pr on four PRs in parallel and simulating merges with git merge-tree let us merge everything with no conflicts.


What was difficult

* Ownership: issues assigned to me (#20, #22, #23, #24) were reassigned and partly merged (#60) without discussion, so my tracker work in #70 was duplicated and had to be closed and ported.
* No partner review at the end: my last five PRs (#69, #73, #75, #78, #79) were merged after an agent /review-pr review only, recorded openly in each PR, instead of a human review as the DoD expects.
* The Vercel preview failed on every PR from #73 on and nobody with Vercel access fixed it, so the “preview checked” DoD item couldn’t be met.
* Local environment friction on Windows: partly installed node_modules, an out-of-date local database, CRLF line endings failing lint.
* Not all #79 commits followed strict TDD: some UI commits were tested after the change.


What I learned

* Hooks enforce rules that permission allowlists can’t (the git-options hook after git show --output slipped through settings.json).
* A RED test that unexpectedly passes means the test is wrong or the feature already exists, so check it before writing code.
* Honest AI disclosure matters: the agent review found that a PR body still named a human reviewer who hadn’t reviewed, and we fixed it.
* Keep an eye on Claude Code’s mode: auto mode can run merges or closes without asking, so I switch to manual for anything that changes GitHub.


Action items

1. Agree on issue ownership at sprint planning and don’t reassign without asking.
2. Set a review deadline (e.g., 24 hours) so PRs don’t pile up before the deadline.
3. Fix a broken deploy/preview as soon as it fails, and give both partners access to Vercel.
```
