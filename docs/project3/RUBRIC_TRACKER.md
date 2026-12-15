# Project 3 Rubric Tracker (200 pts + up to 10 bonus)

**Statuses:**
- **VERIFIED:** real evidence exists and is linked.
- **IN PROGRESS:** partial evidence exists.
- **PLANNED:** not started.
- **BLOCKED:** waiting on a dependency.
- **REQUIRES HUMAN ACTION:** only a person can do it (accounts, meetings, writing, approvals).

**Owners are PROPOSED** until confirmed (see `TEAM_RESPONSIBILITIES.md`). Sprint 2 owners follow the 2026-12-13 update in that file.

**Rule:** a row moves to VERIFIED only when the "Actual evidence" column links to a real commit, CI run, PR, deployment, or screenshot.

_Last updated: 2026-12-06 (Sprint 1 progress; statuses backed by merged PRs and CI runs linked below)._

## A. Application Quality — 40 pts
Excellent: production-ready, deployed on Vercel, polished UI, 2+ user roles, real problem solved, portfolio-worthy.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| Module 1 Rewards Optimizer (+ wallet) | #4 | 1 | Haomiao | Merged PR, prod URL | IN PROGRESS (merged; prod URL pending #26) | PR #43 merged: persistent per-user wallet + optimizer behind `requireUser`. Manual check: [`evidence/manual-verification-2026-12-06.md`](evidence/manual-verification-2026-12-06.md) |
| Module 2 Card Comparison | #5 | 1 | Togzhan | Merged PR, prod URL | PLANNED | |
| Module 3 CPP Calculator | #6 | 1 | Togzhan | Merged PR, prod URL | IN PROGRESS | Pure logic merged in PR #32 (Togzhan); UI pending |
| Module 4 Welcome Bonus Tracker | #20 | 2 | Haomiao (Sprint 2) | Merged PR, prod URL | PLANNED | |
| Module 5 Annual Fee Analyzer | #21 | 2 | Haomiao | Merged PR, prod URL | IN PROGRESS | Pure calculator slice on branch `feat/21-annual-fee-analyzer` (`6c881ed` → `85b1905` → `9b86e2f`), unmerged; UI and catalog fees wait on #2/#4 |
| Persistent data (Postgres + Prisma) | #2 | 1 | Haomiao | Migration + seed; data survives redeploy | VERIFIED | Production wallets survived redeploy `dpl_GpsM…` ([`evidence/deployment.md` §7](evidence/deployment.md)); preview writes isolated on a Neon branch. PR #41: schema, 2 migrations, insert-only seed, CI `integration` job ([run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47684370802)) |
| 2+ user roles (USER/ADMIN) enforced server-side | #3, #22 | 1–2 | Haomiao | Authz tests; admin page demo | IN PROGRESS | PR #42: DB-read roles, `requireAdmin` → 403, IDOR tests ([`evidence/auth.md`](evidence/auth.md)). Google + GitHub OAuth with role-safe provisioning (PR #50, #47 closed; [`evidence/google-oauth.md`](evidence/google-oauth.md)). Admin page pending #22 |
| Polished, responsive, accessible UI; loading/error states | #27 | 2 | Togzhan (lead) | Screenshots at 375px, Lighthouse a11y | PLANNED | |
| Deployed on Vercel (public production URL) | #26 | 2 | Haomiao | Prod URL | IN PROGRESS | https://cardwise-cs6983-p3.vercel.app; production deployment `dpl_8Pbo…` @ `dff1954` applied both migrations and the seed to Neon `main` and is healthy ([`evidence/deployment.md` §6](evidence/deployment.md)). #17 closed. Deploy-on-merge stage pending #26 |
| Real problem, portfolio-worthy | all | — | Both | README + video | PLANNED | |

## B. Claude Code Mastery — 55 pts
Excellent: rich CLAUDE.md with @imports and git evolution; 2+ iterated skills with usage evidence; 2+ hooks enforcing quality; MCP via .mcp.json; agents with evidence; parallel worktree development; 2+ PRs with writer/reviewer + C.L.E.A.R. + AI disclosure.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| CLAUDE.md comprehensive, with @imports | #18 | 1–2 | Both | `CLAUDE.md` | IN PROGRESS | `CLAUDE.md` (imports `@docs/MVP_SCOPE.md`, `@docs/PROJECT_PROPOSAL.md`, `@docs/project3/DEFINITION_OF_DONE.md`) |
| CLAUDE.md evolution visible in git | #18 | 1–2 | Both | `git log -p CLAUDE.md` with ≥3 meaningful revisions | VERIFIED | `d742903` → `7264456` → `7d763d6` → `8be7722` (Prisma) → `1973cf1` (RBAC) → `57f162f` (Sprint 1 CI/hooks, PR #45) |
| Auto-memory usage | #18 | 1–2 | Both | Memory files / `/memory` screenshots from real sessions | VERIFIED | [`evidence/claude-md-memory.md`](evidence/claude-md-memory.md): `/memory` screenshot, 2 feedback memories, behaviour after compaction |
| ≥2 skills in `.claude/skills/` (`/add-feature`, `/review-pr`) | #8, #9 | 1 | Haomiao / Togzhan | SKILL.md files | IN PROGRESS | `/add-feature` merged (PR #34); `/review-pr` PR #33 open (Togzhan) |
| Skills iterated v1 → v2 (target: both skills) | #8, #9 | 1 | Haomiao / Togzhan | v1 and v2 commits + change rationale | IN PROGRESS | `/add-feature` v1 `1e7aebb` → v2 `88e374f` ([`evidence/skills.md`](evidence/skills.md)); `/review-pr` v1 `7886f26` → v2 `ad2e537` in PR #33 ([`CHANGELOG.md`](../../.claude/skills/review-pr/CHANGELOG.md)) |
| Skill usage evidence from both partners | #8, #9 | 1–2 | Both | Session logs/screenshots on real tasks | IN PROGRESS | Haomiao: `/add-feature` on #4 (v1) and #21 (v2), see [`evidence/skills.md`](evidence/skills.md); Togzhan usage pending |
| ≥2 hooks in `.claude/settings.json` | #12 | 1 | Haomiao | settings.json + hook scripts | VERIFIED | PR #38: 4 hooks in [`.claude/hooks/`](../../.claude/hooks/) |
| ≥1 PreToolUse/PostToolUse hook | #12 | 1 | Haomiao | Session showing it fire | VERIFIED | `.env` block + format-on-edit in real `claude -p` sessions ([`evidence/hooks.md`](evidence/hooks.md)) |
| ≥1 quality-enforcement hook (Stop → tests) | #12 | 1 | Haomiao | Session showing it fire | VERIFIED | Stop gate blocked once on failing tests, then passed ([`evidence/hooks.md`](evidence/hooks.md)) |
| MCP server via shared `.mcp.json` (GitHub MCP; Playwright MCP optional) | #10 | 1 | Haomiao | `.mcp.json` committed | VERIFIED | GitHub MCP in `.mcp.json`, merged in PR #34 (#10 closed under the revised criteria) |
| MCP used in the real workflow | #10 | 1 | Haomiao | Session log/screenshots | VERIFIED | GitHub MCP `issue_read` in the #4 and #21 runs ([`evidence/mcp.md`](evidence/mcp.md)) |
| Custom sub-agent(s) in `.claude/agents/` with execution evidence | #13 | 1 | Haomiao | Agent files + output on real PRs | VERIFIED | `security-reviewer` (PR #37); output posted on PRs #41, #42, #43; findings fixed or justified ([`evidence/agents-runs/`](evidence/agents-runs/)) |
| ≥2 features developed in parallel in worktrees | #7 | 1 | Togzhan (+ Haomiao) | `git worktree list`, overlapping branch history | IN PROGRESS | Project-level: Track A ∥ Track B worktrees ([`evidence/worktrees.md`](evidence/worktrees.md)); #5 ∥ #6 feature overlap pending (Togzhan) |
| ≥2 PRs with writer/reviewer pattern | #14 | 1–2 | Both | PR links | IN PROGRESS | PRs #41–#43: writer agents + `security-reviewer`; human partner review pending |
| C.L.E.A.R. applied in PR review comments | #14 | 1–2 | Both | PR comments | PLANNED (definition in DoD §4, from Week 11 lecture) | |
| AI disclosure metadata in PRs | #14, PR template | 1–2 | Both | PR bodies | VERIFIED | AI disclosure section in PRs #35, #37–#39, #41–#44 |

## C. Testing & TDD — 30 pts
Excellent: TDD red-green-refactor for 3+ features visible in git; 70%+ coverage; unit + integration + E2E (Playwright); tests verify behavior and edge cases.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| TDD feature 1: Rewards Optimizer | #4 | HW4 + 1 | Haomiao | RED→GREEN→REFACTOR commits | VERIFIED | HW4 `044484a` → `d563392`, `568acc0` → `1d6f0e2`, `6fd9c0d`; wallet `8761956` → `637bbf8` → `661226c`, `b5b9d23` → `a875f25` → `f595ecf` (PR #43, merge commit) |
| TDD feature 2: Card Comparison | #5 | 1 | Togzhan | RED→GREEN→REFACTOR commits | PLANNED | |
| TDD feature 3: CPP Calculator | #6 | 1 | Togzhan | RED→GREEN→REFACTOR commits | IN PROGRESS | PR #32 (Togzhan): `5807a3b` → `c7f9a97`, `03ee9e4` → `0eebb0d` → `496e341`, `5bd659f` → `6ee27fa` → `e5bf4c3` |
| TDD features 4–5 (Bonus Tracker, Annual Fee), preferred | #20, #21 | 2 | Haomiao (Sprint 2) | RED→GREEN→REFACTOR commits | IN PROGRESS | #21 Annual Fee: `6c881ed` → `85b1905` → `9b86e2f` (unmerged); #20 not started |
| Unit tests | all | 1–2 | Both | Vitest | IN PROGRESS | 203 unit tests on `main` (2026-12-06) |
| Integration tests (DB + authorization, incl. denial paths) | #23 | 2 | Haomiao (Sprint 2) | Vitest integration suite in CI | IN PROGRESS | 70 integration tests on `main` (catalog, authorization incl. IDOR/demoted admin, wallet, OAuth account policy) in the CI `integration` job; #23 extends them |
| ≥1 Playwright E2E | #24 | 2 | Haomiao (Sprint 2) | E2E in CI | PLANNED | |
| ≥70% coverage, enforced in CI | #23 | 2 | Haomiao (Sprint 2) | Coverage report + threshold failure | IN PROGRESS | Coverage artifact in CI (#15); unit coverage 46.66% lines on `main` (2026-12-06); threshold pending #23 |

## D. CI/CD & Production — 35 pts
Excellent: all 8 pipeline stages green; 4+ security gates; OWASP in CLAUDE.md.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| 1. Lint (ESLint + Prettier) | #15 | 1 | Haomiao | Green CI run | VERIFIED | [green](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681842662), [blocked demo](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681847954) |
| 2. Typecheck (`tsc --noEmit`) | #15 | 1 | Haomiao | Green CI run | VERIFIED | [run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681842662) |
| 3. Unit + integration tests | #15, #23 | 1–2 | Haomiao | Green CI run | VERIFIED | `test` + `integration` jobs ([run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47684370802)) |
| 4. E2E (Playwright) | #24 | 2 | Haomiao (Sprint 2) | Green CI run | PLANNED | |
| 5. Security scan (`npm audit`) | #15 | 1 | Haomiao | Green CI run | VERIFIED | `audit` job ([run](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681842662)) |
| 6. AI PR review (claude-code-action / `claude -p`) | #25 | 2 | Haomiao | AI comment on PR | REQUIRES HUMAN ACTION (API key secret) | |
| 7. Vercel preview deploy | #17 | 1 | Haomiao | Preview URL on PR | VERIFIED | PR #44 preview `dpl_4DuBAX…`: `vercel-build` migrations and seed on the Neon branch `preview/feat/17-vercel-preview`; manual sign-in, wallet and optimizer check ([`evidence/deployment.md`](evidence/deployment.md)) |
| 8. Production deploy on merge to main | #26 | 2 | Haomiao | Deploy run + prod URL | PLANNED | |
| All 8 stages green in one run | #26 | 2 | Haomiao | Run link + screenshot | PLANNED | |
| Gate: pre-commit secrets detection (Gitleaks) | #16 | 1 | Haomiao | Blocked fake-secret demo | VERIFIED | Local block + [CI block](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/47681793083) ([`evidence/security-gates.md`](evidence/security-gates.md)) |
| Gate: dependency scanning (npm audit in CI) | #15 | 1 | Haomiao | CI job | VERIFIED | `audit` is a required check on `main` |
| Gate: SAST or security sub-agent | #13 | 1 | Haomiao | Agent output on PRs | VERIFIED | `security-reviewer` output on PRs #41, #42, #43 |
| Gate: security acceptance criteria in DoD | — | 1 | Both | `DEFINITION_OF_DONE.md` §3 | VERIFIED | DoD §3 applied in PRs #41–#43 (security sections + triage) |
| OWASP Top 10 in CLAUDE.md | #18 | 1 | Both | CLAUDE.md section | VERIFIED | `CLAUDE.md` § Security considerations: A01, A03, A04, A05, A06, A07, XSS |

## E. Pair Process — 25 pts
Excellent: 2+ sprints with planning + retrospectives; branch-per-issue with PR reviews; 3+ async standups/sprint/partner; C.L.E.A.R. in reviews; AI disclosure.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| Sprint 1 planning record | #1 | 1 | Both | `docs/sprints/sprint-1/PLANNING.md` | REQUIRES HUMAN ACTION (meeting 11-25) | |
| Sprint 1 retrospective | #1 | 1 | Both | `.../RETROSPECTIVE.md` | REQUIRES HUMAN ACTION | |
| Sprint 2 planning + retrospective | #19 | 2 | Both | sprint-2 files | REQUIRES HUMAN ACTION | |
| ≥3 async standups/sprint/partner (≥12 total) | #1, #19 | 1–2 | Both | `STANDUPS.md` | REQUIRES HUMAN ACTION | |
| GitHub Issues with testable acceptance criteria | — | — | Both | Issues #1–#31 | IN PROGRESS | [Issues](https://github.com/stone-coding/cardwise-cs6983-p3/issues) (created; to be confirmed at planning) |
| Branch-per-issue with partner PR reviews | #14 | 1–2 | Both | PR history | IN PROGRESS | Branch-per-issue PRs #32–#44; partner reviews pending |
| C.L.E.A.R. in reviews + AI disclosure | #14 | 1–2 | Both | PR comments | PLANNED (C.L.E.A.R. definition in DoD §4) | |
| Balanced contributions | all | 1–2 | Both | `git shortlog -sn`, PR counts | PLANNED | |

## F. Documentation & Demo — 15 pts
Excellent: clear README with Mermaid architecture diagram; published blog post with AI workflow insights; polished 5–10 min video; 500-word reflections with specific Claude Code insights.

| Criterion | Issue | Sprint | Proposed owner | Required evidence | Status | Actual evidence |
|---|---|---|---|---|---|---|
| README (setup, env, tests, deploy, URLs) | #28 | 2 | Haomiao | README | PLANNED | |
| Mermaid architecture diagram | #28 | 2 | Haomiao | Renders on GitHub | PLANNED | |
| Published pair blog post | #29 | 2 | Both | Public URL | REQUIRES HUMAN ACTION | |
| 5–10 min video demo | #30 | 2 | Both | Video URL | REQUIRES HUMAN ACTION | |
| Individual 500-word reflections (each partner, self-written) | #30 | 2 | Each | Two documents | REQUIRES HUMAN ACTION | |
| Showcase Google Form + thumbnail | #30 | 2 | Both | Confirmation | REQUIRES HUMAN ACTION | |

## Prerequisites (not scored, but gate everything)
| Item | Status |
|---|---|
| Professor approval in #projects (≤ 2026-12-09 02:59) | REQUIRES HUMAN ACTION |
| Pair arrangement confirmed by professor | REQUIRES HUMAN ACTION |
| Togzhan's GitHub username + collaborator access | REQUIRES HUMAN ACTION |
| Team approval of sprints and ownership | REQUIRES HUMAN ACTION |

## Bonus (tracked separately; required rubric first)
| Bonus | Pts | Issue | Status |
|---|---|---|---|
| fast-check property-based tests | +3 | #31 | PLANNED (conditional) |
| Stryker mutation testing | +3 | — | Not planned |
| Agent SDK feature in app | +4 | — | Not planned (scope constraint) |
