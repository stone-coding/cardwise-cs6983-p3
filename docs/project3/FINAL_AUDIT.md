# Project 3 final rubric audit (updated 2026-12-14 PST, Claude-prepared, facts only)

This audit is based on the **verified engineering baseline `origin/main` at `d502458`**, after #33, #54, #55 and #71 were merged on 2026-12-14 PST (#57–#67 were merged earlier). CI run 49465902546 passed all 7 jobs (lint, typecheck, test, integration, e2e, audit, gitleaks). Production smoke run 49465902515 passed: `/api/health` served `d502458fda16…`, and `/`, `/signin`, `/api/health` and `/api/auth/providers` returned 200 while `/wallet` redirected to sign-in. The production home page lists all six module links. #69 and #70 (Togzhan) remain open and were not touched.

Status: **Met** (evidence exists on main), **Partial**, **Gap** (something is missing), **Human** (needs a person; Claude must not do it).

## Application Quality (40)

| Requirement | Status | Evidence / gap |
|---|---|---|
| Deployed on Vercel | Met | https://cardwise-cs6983-p3.vercel.app. The production smoke on every push to main checks that `/api/health` reports the pushed SHA and that the key routes respond |
| 5 business modules | Met | All five are on main: Rewards Optimizer, Card Comparison (#55, landed via #71), Travel Points/CPP Calculator (#54), Welcome Bonus Tracker (#60) and Annual Fee Analyzer (#61), plus the wallet and admin catalog (#62) |
| 2+ user roles | Met | USER and ADMIN; `/admin` returns 403 to non-admins (E2E) |
| Polished UI | Human | Judge in the video. All modules have loading, empty and error states and are tested at 375px for the main flows |

## Claude Code Mastery (55)

| Requirement | Status | Evidence / gap |
|---|---|---|
| CLAUDE.md with @imports and git evolution | Met | 3 @imports; `git log --follow CLAUDE.md` |
| 2+ iterated skills with usage evidence | Met | Both are on main: `/add-feature` v1→v2 (Haomiao) and `/review-pr` v1→v2.1 (Togzhan, #33 merged as `c9f50cf`). `/review-pr` was used on #57, #58 and #59 |
| 2+ hooks enforcing quality | Met | PreToolUse ×2 (protect-files, protect-env-bash), PostToolUse (format-lint), Stop (test gate) |
| MCP via `.mcp.json` | Met | GitHub MCP; evidence in `docs/project3/evidence/mcp.md`. Playwright MCP was #52 |
| Agents with evidence | Met | `security-reviewer` sub-agent; reports posted on #60, #61 and #62 |
| Parallel worktrees | Met | `docs/project3/evidence/worktrees.md`; #60–#66 were developed in parallel worktrees |
| 2+ PRs with writer/reviewer, C.L.E.A.R. and AI disclosure | Met | Haomiao's C.L.E.A.R. reviews are on Togzhan's #33 and #52–#55. Writer (Claude) plus security-reviewer agent on #60–#62. Togzhan reviewed #57, #58 and #59 with `/review-pr` (C.L.E.A.R. comments) on 2026-12-14 PST: she **approved #58** and **requested changes on #57 and #59**. The owner merged #57 and #59 over those requests (DoD partner-approval exception) |

## Testing & TDD (30)

| Requirement | Status | Evidence / gap |
|---|---|---|
| RED→GREEN→REFACTOR for 3+ features | Met | `(RED)` commits before implementation for HW4 rewards, #2, #3, #4, #20, #21, #22, #26 and #47 (`git log --grep "(RED)"`) |
| 70%+ coverage | Met | Main `d502458`, CI run 49465902546: **combined unit + integration gate 96.68% statements / 93.19% branches / 97.59% functions / 97.5% lines** (threshold 70%). The unit-only report from the `test` job is 75.36 / 71.26 / 72.89 / 75.91. See `evidence/coverage.md` |
| Unit + integration + E2E | Met | Local run on tree-identical `8447051` (same tree as `d502458`): **unit 598/598, integration 103/103, Playwright E2E 16/16**, npm audit 0 vulnerabilities; the CI `test`, `integration` and `e2e` jobs passed on `d502458` |

## CI/CD & Production (35)

| Stage | Status | Evidence |
|---|---|---|
| Lint (ESLint + Prettier) | Met | `lint` job |
| Typecheck | Met | `typecheck` job |
| Unit + integration | Met | `test`, `integration` jobs |
| E2E | Met | `e2e` job |
| Security (npm audit, Gitleaks) | Met | `audit` and `gitleaks` jobs, plus the pre-commit Gitleaks hook |
| AI review | Met | Verified 2026-12-13. **Root cause of the earlier failures:** the `ANTHROPIC_API_KEY` secret held a non-Anthropic credential. Diagnostic run 49162852321 (attempt 1) printed the API error 'Invalid API key' and classified the key's prefix as unrecognised, without printing the key. The owner replaced the secret with a new Console API key. Attempt 2 succeeded and posted a real review: https://github.com/stone-coding/cardwise-cs6983-p3/pull/68#issuecomment-7680277333. The temporary diagnostic PR #68 was closed unmerged, so `ai-review.yml` on main is unchanged |
| Preview deploy | Partial | Fixed 2026-12-13 (the Neon Free plan's 10-branch limit was the cause; see `evidence/vercel-previews.md`), and #61 and #67 previews were READY. **#71's preview (`dpl_5TNKCN…`) failed on 2026-12-14 with zero build events. The Neon console confirmed the cause: 10 of 10 branches and "Branch limit reached", taken by preview branches of merged, closed and open PRs.** No infrastructure change was made. The preview is not a required check; the same tree was verified locally and by the production smoke |
| Prod deploy | Met | Vercel production deploys from main; checked by the production-smoke workflow |
| 4+ security gates; OWASP in CLAUDE.md | Met | Gitleaks, npm audit, security-reviewer agent, and security criteria in the DoD; OWASP section in CLAUDE.md |

## Pair Process (25): largest risk

| Requirement | Status | Evidence / gap |
|---|---|---|
| 2 sprint plannings | **Human** | `sprint-1/PLANNING.md` exists. **`sprint-2/PLANNING.md` meeting record is unfilled.** #57 (Sprint 2 ownership) was merged on 2026-12-14 while Togzhan's review **disputed the split** (she says #20, #22, #23 and #24 were reassigned without asking her). The ownership table stays labelled PROPOSED |
| 2 retrospectives | **Human** | **Both `RETROSPECTIVE.md` files are empty templates ("NOT YET HELD")** |
| 3+ standups per sprint per partner | **Human** | **All 12 entries in `sprint-1/STANDUPS.md` and `sprint-2/STANDUPS.md` are blank on main.** Each partner must write their own entries with the actual dates; they must not be backdated |
| Branch-per-issue with PR reviews | Met | Branch per issue, with reviews in both directions (see above) |
| Contribution balance | Risk | Commits reachable from `d502458`: 182 by Haomiao (two git identities: 151 + 31) and 63 by Togzhan. The rubric allows a ±10% individual adjustment |

## Documentation & Demo (15)

| Requirement | Status | Evidence / gap |
|---|---|---|
| README with Mermaid | Met | Merged in #58 (`600387c`) with MIT `LICENSE`; Togzhan approved it and agreed to MIT for her contributions |
| Thumbnail | Met | `docs/project3/showcase/thumbnail.png` is on main (#59, 50,365 bytes) |
| Blog post (pair, published) | Human | Not started in the repo |
| Video 5–10 min | Human | Script in `DEMO_SCRIPT.md` (#59) |
| Reflections, 500 words each | Human | Each partner writes their own |

## Outstanding human actions (in priority order)

1. ~~Fix the AI review key~~: done 2026-12-13 (see the CI/CD table).
2. **Both:** write your own standups (3 per sprint each) with the actual dates, then hold and record both retrospectives and the Sprint 2 planning record.
3. ~~Merge #33, #54 and #55~~: done 2026-12-14 with merge commits (#55 through #71, which keeps Togzhan's commits unchanged). Reviews of #57–#59: done 2026-12-14.
4. **Both:** publish the blog post, record the video, and write your reflections.
5. **Haomiao:** submit the Showcase form and Canvas (the thumbnail is on main).
6. **Optional housekeeping:** the Neon project is at its 10-branch limit again (preview branches of merged or closed PRs), so new PR previews fail to provision until stale branches are deleted in the Neon console.

## 2026-12-15 09:00 PST fallback: no longer needed

Togzhan reviewed #57–#59 on 2026-12-14 PST. #58 was approved and merged. The owner merged #57 and #59 with merge commits despite her change requests, without revising the ownership split or the demo script.

Submission target: 2026-12-15 12:00 (hard deadline 2026-12-16 02:59).
