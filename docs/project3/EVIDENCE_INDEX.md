# Evidence Index — for graders

A single place to find every grading artifact. Each row links directly to real evidence. A row stays **pending** until the work actually exists. Raw evidence lives in [`docs/project3/evidence/`](evidence/), plus PRs, CI runs, and deployments.

_Last updated: 2026-12-15 (final delivery). Engineering baseline: 717 passing tests (598 unit, 103 integration, 16 E2E), 96.68% combined statement coverage in scope; see [`FINAL_AUDIT.md`](FINAL_AUDIT.md)._

**Key URLs**

| What | URL |
|---|---|
| Repository | https://github.com/stone-coding/cardwise-cs6983-p3 |
| Production app | https://cardwise-cs6983-p3.vercel.app (migrated and seeded on the #44 merge, [`evidence/deployment.md` §6](evidence/deployment.md); full production criteria in #26) |
| Vercel preview | PR #44 previews and fresh preview `dpl_FVwN…`; [`evidence/deployment.md`](evidence/deployment.md) §4 and §7 (Neon preview branches, write-isolation test) |
| Blog post | https://medium.com/@stone.haomiao.shi/building-cardwise-with-claude-code-from-ai-assisted-development-to-production-7df089e93776 (written and published by Haomiao, 2026-12-14) |
| Video demo | Full (5–10 min): https://youtu.be/L_BieSJiRL4 · 3-min showcase: https://www.youtube.com/watch?v=U8ZElJjD12s · Slides: https://docs.google.com/presentation/d/12DSgZgMo_1pr6igWEMTiYRuxgIyF1X4Q6tYCd-iD9gE/edit?usp=sharing |
| CI workflow runs | https://github.com/stone-coding/cardwise-cs6983-p3/actions |
| Backlog / milestones | [Issues](https://github.com/stone-coding/cardwise-cs6983-p3/issues) · [Sprint 1](https://github.com/stone-coding/cardwise-cs6983-p3/milestone/1) · [Sprint 2](https://github.com/stone-coding/cardwise-cs6983-p3/milestone/2) |

## Claude Code Mastery

| Artifact | Location | Status |
|---|---|---|
| CLAUDE.md (@imports, OWASP) | [`CLAUDE.md`](../../CLAUDE.md) | Exists |
| CLAUDE.md evolution | `git log --follow -p CLAUDE.md`: `d742903` (/init baseline) → `7264456` (HW4 iteration) → `7d763d6` (P3 planning) → `8be7722` (Prisma, #2) → `1973cf1` (RBAC/A07, #3) → `57f162f` (Sprint 1 CI/hooks/agents, PR #45) | Exists ([details](evidence/claude-md-memory.md)) |
| `/init` baseline output | [`docs/hw4/evidence/CLAUDE.init-output.md`](../hw4/evidence/CLAUDE.init-output.md) | Exists (HW4, Haomiao) |
| Permissions | [`.claude/settings.json`](../../.claude/settings.json) | Exists |
| Auto-memory evidence | [`evidence/claude-md-memory.md`](evidence/claude-md-memory.md) ([`/memory` screenshot](evidence/memory/memory-command-2026-12-06.png)) | Exists: auto-memory on, 2 real feedback memories, behaviour after compaction (#18) |
| Skills v1 → v2 + usage | [`.claude/skills/add-feature/SKILL.md`](../../.claude/skills/add-feature/SKILL.md), [`evidence/skills.md`](evidence/skills.md); `/review-pr` v1: [`versions/SKILL.v1.md`](../../.claude/skills/review-pr/versions/SKILL.v1.md) (first committed in `7886f26`), [explore/plan session log](evidence/review-pr-v1-explore-plan-session.txt); v2: [`SKILL.md`](../../.claude/skills/review-pr/SKILL.md) (`ad2e537`), rationale in [`CHANGELOG.md`](../../.claude/skills/review-pr/CHANGELOG.md); review comments: [v1 on #33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7460246432), [v1 on #52](https://github.com/stone-coding/cardwise-cs6983-p3/pull/52#issuecomment-7472660992), [v2 on #33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33#issuecomment-7473078211); v2.1 (`5b76182`): [#57](https://github.com/stone-coding/cardwise-cs6983-p3/pull/57#issuecomment-7721654712), [#58](https://github.com/stone-coding/cardwise-cs6983-p3/pull/58#issuecomment-7721931019), [#59](https://github.com/stone-coding/cardwise-cs6983-p3/pull/59#issuecomment-7722107257), and #69, #73, #75, #78, #79 (links in [`evidence/skills.md`](evidence/skills.md#usage-review-comments-on-real-prs)) | `/add-feature` v1 `1e7aebb` → v2 `88e374f`, used on #4 and #21, merged in PR #34 (#8 closed). `/review-pr` (#9, Togzhan): v1 → v2 → v2.1 + `protect-git-options.mjs` hook, merged in PR #33 (`c9f50cf`), #9 [closed](https://github.com/stone-coding/cardwise-cs6983-p3/issues/9#issuecomment-7746261638); used on #33, #52, #57–#59, #69, #73, #75, #78, #79; "used by each partner" not met (no run by Haomiao) |
| Hooks + firing evidence | [`.claude/hooks/`](../../.claude/hooks/), [`evidence/hooks.md`](evidence/hooks.md) | PreToolUse ×2, PostToolUse format/lint, Stop test gate; real `claude -p` sessions. PR #38 (#12 closed) |
| MCP config + usage | [`.mcp.json`](../../.mcp.json), [`evidence/mcp.md`](evidence/mcp.md) | GitHub MCP used for issue reads (PR #34, #10 closed). Playwright MCP (optional, Togzhan): added to the shared `.mcp.json` and used for one exploratory browser check of the **HW4 unauthenticated optimizer page at `/` (`7127727`)**, not `main`'s signed-in `/optimizer` (valid flow, invalid input, an a11y finding); see [setup](evidence/mcp.md#playwright-mcp--reproduce-the-setup) and [usage + screenshots](evidence/mcp.md#playwright-mcp-usage--rewards-optimizer-check-togzhan). This is not E2E coverage: Playwright E2E stays mandatory (#24) |
| Sub-agents + output | [`.claude/agents/security-reviewer.md`](../../.claude/agents/security-reviewer.md), [`evidence/agents.md`](evidence/agents.md), [`evidence/agents-runs/`](evidence/agents-runs/) | Run on 3 real PRs, with output posted on [#41](https://github.com/stone-coding/cardwise-cs6983-p3/pull/41#issuecomment-7462292122), [#42](https://github.com/stone-coding/cardwise-cs6983-p3/pull/42#issuecomment-7462292493) and [#43](https://github.com/stone-coding/cardwise-cs6983-p3/pull/43#issuecomment-7462292794). Findings triaged in [`database.md`](evidence/database.md), [`auth.md`](evidence/auth.md) and [`wallet.md`](evidence/wallet.md). PR #37 (#13 closed) |
| Worktree parallel development | [`evidence/worktrees.md`](evidence/worktrees.md) | Project-level evidence: Track A (#2→#3→#4) ∥ Track B (#15, #16, #12, #13) in separate worktrees. #7 (Togzhan's #5 ∥ #6 in worktrees `cardwise-5` / `cardwise-6ui`; PRs #54, #55 merged): [closed](https://github.com/stone-coding/cardwise-cs6983-p3/issues/7#issuecomment-7746234144) |
| Writer/reviewer PRs with C.L.E.A.R. + AI disclosure | PRs #41, #42, #43 (writer agents + `security-reviewer` + AI disclosure in each body); #54, #55 (Togzhan writes, Haomiao reviews); #57–#59 (Haomiao writes, Togzhan reviews with `/review-pr` v2.1 + C.L.E.A.R.) | Done: #14 [closed](https://github.com/stone-coding/cardwise-cs6983-p3/issues/14#issuecomment-7746251974); the C.L.E.A.R. definition is in DoD §4 (Week 11 lecture) |

## Testing & TDD

| Artifact | Location | Status |
|---|---|---|
| TDD feature 1: Rewards Optimizer + wallet (Haomiao) | HW4: `044484a` → `d563392`, `568acc0` → `1d6f0e2`, `6fd9c0d` ([logs](../hw4/evidence/test-runs/)). Wallet: `8761956` → `637bbf8` → `661226c` (HW5), `b5b9d23` → `a875f25` → `f595ecf` ([evidence/wallet.md](evidence/wallet.md)). PR #43 | Merged (#4 closed) |
| TDD: database (#2) and auth (#3) | DB `33026be` → `a942eed` → `29f151b`, plus security cycle `905c01f` → `230e8f6` ([db/](evidence/db/)). Auth `e3f4c4e` → `db8e2c8`, `2e825e1` → `feb4fb2` → `0e96aba`, plus security cycle `209d965` → `a7e15d7` ([auth/](evidence/auth/)) | Merged (PRs #41, #42) |
| TDD feature 2: Card Comparison (Togzhan) | `feat/5-card-comparison`: `3b8d32d` → `95096a0`, `0166ad1` → `c9da95f`, `2b6c5a1` → `694bb66` → `fbe60c0`, `f7d06f9` → `6efe789`; page `036ddb8`; security fix `d427e5b` ([evidence/card-comparison.md](evidence/card-comparison.md), [run captures](evidence/card-comparison/), [security review](evidence/agents-runs/security-review-issue-5.md)). Built in its own worktree in parallel with #6 (#7, PR #54) | Draft PR #55 open; manual verification passed locally on 2026-12-14 ([results and screenshots](evidence/card-comparison.md#manual-verification-results-2026-12-14)) |
| TDD feature 3: CPP Calculator (pure logic) | PR #32 (Togzhan): `5807a3b` → `c7f9a97`, `03ee9e4` → `0eebb0d` → `496e341`, `5bd659f` → `6ee27fa` → `e5bf4c3` | Logic merged; #6 UI open |
| TDD features 4–5 | #21 slice `6c881ed` → `85b1905` → `9b86e2f` on `feat/21-annual-fee-analyzer` (unmerged); #20 | _pending_ |
| Unit + integration tests | 203 unit and 70 integration tests on `main`. Integration runs against Postgres in the CI `integration` job ([run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47684370802)) | Exists |
| Coverage | `coverage` artifact uploaded by CI ([run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681842662)). Unit coverage on `main` is **46.66% lines** (2026-12-06), below the 70% target | _gate pending (#23)_ |
| Playwright E2E | CI run link | _pending (#24)_ |

## Application Quality

| Artifact | Location | Status |
|---|---|---|
| Responsive, accessible UI; loading/error states (#27, Togzhan) | [`evidence/ui-polish.md`](evidence/ui-polish.md): audit and gap table, TDD `0da0a85` → `e1c3584`, `94e4c0c` → `1d1abe0`, `77ec3f2` → `4e52602` ([RED captures](evidence/ui-polish/)); E2E [`e2e/ui-polish.spec.ts`](../../e2e/ui-polish.spec.ts) checks no horizontal scroll at 375px, the nav landmark, titles and 403/404; Lighthouse a11y 100 on `/` and `/cpp` ([screenshots](evidence/ui-polish/)); [security review](evidence/agents-runs/security-review-issue-27.md) (no High/Medium) | Branch `feat/27-ui-polish`, PR pending; follow-ups 6, 7, 12, 15 deferred |

## CI/CD & Security

| Artifact | Location | Status |
|---|---|---|
| Workflow | [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), [`evidence/ci.md`](evidence/ci.md) | lint, typecheck, test (+coverage), integration, audit, gitleaks; `permissions: contents: read`; SHA-pinned actions |
| Green run / blocked run | Green: [PR #35 run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681842662). Lint blocked: [PR #36 run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681847954) (demo, closed) | Exists (#15 closed) |
| Required checks on `main` | Branch protection: lint, typecheck, test, audit, gitleaks, integration; admins included; no force pushes; merge commits only | Exists |
| Run with all 8 stages green | run link + screenshot | _pending (#24, #25, #17, #26)_ |
| Gitleaks pre-commit + CI | [`evidence/security-gates.md`](evidence/security-gates.md). CI block: [PR #40 run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681793083) (`generic-api-key`, redacted; demo closed) | Exists (#16 closed) |
| npm audit gate | CI `audit` job (`--audit-level=high`) | Exists |
| Security sub-agent output | PR comments on #41, #42, #43 (see above); #47 run in [`agents-runs/security-review-issue-47.md`](evidence/agents-runs/security-review-issue-47.md) | Exists |
| Google + GitHub OAuth, account-conflict policy (#47) | [`evidence/google-oauth.md`](evidence/google-oauth.md) | Merged (PR #50, #47 closed). Verified locally, in production, after a redeploy, and on a fresh Preview; intermittent conflict documented with its uncertainty. Auth frozen |
| Security DoD | [`DEFINITION_OF_DONE.md` §3](DEFINITION_OF_DONE.md) | Applied on PRs #41–#43 |
| Manual sign-in / wallet verification | [`evidence/manual-verification-2026-12-06.md`](evidence/manual-verification-2026-12-06.md) + [screenshots](evidence/manual/) | Exists (Haomiao, local, 2026-12-06) |

## Pair Process

| Artifact | Location | Status |
|---|---|---|
| Sprint 1 planning / standups / retro | [`docs/sprints/sprint-1/`](../sprints/sprint-1/); Togzhan's standups and retro via PR [#74](https://github.com/stone-coding/cardwise-cs6983-p3/pull/74) (`3869e3c`); Haomiao's retro: [`evidence/retrospectives/haomiao-sprint-1-slack.md`](evidence/retrospectives/haomiao-sprint-1-slack.md) | **Partial (#1).** *Contemporaneous:* Togzhan's 3 standups (Slack; posted 12-06 and 12-13); both partners' written retrospectives (Togzhan 2026-12-14; Haomiao Slack 2026-12-15 00:36:58 PST); proposed plan and ownership (`7d763d6`, 2026-11-25). *Reconstructed 2026-12-15 (labelled):* planning summary and Haomiao's 3 activity summaries (11-25, 12-02, 12-06) from timestamped GitHub evidence. *Gaps:* no planning meeting; no standups posted by Haomiao; no jointly agreed actions |
| Sprint 2 planning / standups / retro | [`docs/sprints/sprint-2/`](../sprints/sprint-2/); Haomiao's retro: [`evidence/retrospectives/haomiao-sprint-2-slack.md`](evidence/retrospectives/haomiao-sprint-2-slack.md) | **Partial (#19).** *Contemporaneous:* Haomiao's retrospective (Slack 2026-12-15 00:37:05 PST); ownership record in PR #57 (disputed by Togzhan). *Reconstructed 2026-12-15 (labelled):* planning summary and Haomiao's 3 activity summaries (12-08, 12-13, 12-14). *Contemporaneous (added 2026-12-15):* Togzhan's 3 standups (12-14, 12-15 ×2; Slack links in [`STANDUPS.md`](../sprints/sprint-2/STANDUPS.md)); Togzhan's retrospective (Slack 2026-12-15 19:48:03 PST; [`evidence/retrospectives/togzhan-sprint-2-slack.md`](evidence/retrospectives/togzhan-sprint-2-slack.md)). *Gaps:* no planning meeting or agreed ownership; no Sprint 2 standups posted by Haomiao; no joint retrospective or agreed actions |
| PR template (C.L.E.A.R. + AI disclosure) | [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Used on PRs #35, #37–#39, #41–#44 |
| Branch-per-issue PRs | PRs [#32](https://github.com/stone-coding/cardwise-cs6983-p3/pull/32) (Togzhan), [#33](https://github.com/stone-coding/cardwise-cs6983-p3/pull/33) (Togzhan), #34–#44 (Haomiao) | Exists |
| Contribution balance | `git shortlog -sn origin/main`, PR author/reviewer list | At `c4f55c7`: commits on `main` Haomiao 184 (two git identities), Togzhan 63; merged PRs Haomiao 28, Togzhan 6; PRs reviewed Haomiao 5, Togzhan 3 |

## Documentation & Demo

| Artifact | Location | Status |
|---|---|---|
| README + Mermaid diagram | [`README.md`](../../README.md) | Exists (#28; PR #58, final links 2026-12-15) |
| Blog / video / showcase | URLs above | Published / uploaded (#29, #30); showcase form submission pending (human) |
| Individual reflections | Submitted by each partner | Haomiao: written (kept private, not linked here); Togzhan: hers to write and submit |
