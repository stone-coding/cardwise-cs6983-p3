# Project 3 final rubric audit (2026-12-13, Claude-prepared, facts only)

This audit is based on `origin/main` at `749e0d7`, after #60–#67 were merged. CI run 49161217724 passed all 7 jobs (lint, typecheck, test, integration, e2e, audit, gitleaks). Production smoke run 49161217607 passed: `/api/health` served `749e0d79…`, and `/`, `/signin`, `/api/health` and `/api/auth/providers` returned 200 while `/wallet` redirected to sign-in. Each row states the evidence and the gap. Nothing here is a grade, and nothing human-authored has been filled in. For the item-by-item boxes, see [`FINAL_SUBMISSION_CHECKLIST.md`](FINAL_SUBMISSION_CHECKLIST.md).

Status: **Met** (evidence exists on main), **Partial**, **Gap** (something is missing), **Human** (needs a person; Claude must not do it).

## Application Quality (40)

| Requirement | Status | Evidence / gap |
|---|---|---|
| Deployed on Vercel | Met | https://cardwise-cs6983-p3.vercel.app. The production smoke on every push to main checks that `/api/health` reports the pushed SHA and that the key routes respond |
| 5 business modules | Partial | Optimizer, wallet, Bonus Tracker (#60), Annual Fee (#61) and admin catalog (#62) are on main. **Card Comparison (#55) and CPP calculator (#54) are Togzhan's open PRs** |
| 2+ user roles | Met | USER and ADMIN; `/admin` returns 403 to non-admins (E2E) |
| Polished UI | Human | Judge in the video. All modules have loading, empty and error states and are tested at 375px for the main flows |

## Claude Code Mastery (55)

| Requirement | Status | Evidence / gap |
|---|---|---|
| CLAUDE.md with @imports and git evolution | Met | 3 @imports; `git log --follow CLAUDE.md` |
| 2+ iterated skills with usage evidence | **Partial** | `/add-feature` v1→v2 is on main. **The second skill, `/review-pr` (Togzhan), is in open PR #33** |
| 2+ hooks enforcing quality | Met | PreToolUse ×2 (protect-files, protect-env-bash), PostToolUse (format-lint), Stop (test gate) |
| MCP via `.mcp.json` | Met | GitHub MCP; evidence in `docs/project3/evidence/mcp.md`. Playwright MCP was #52 |
| Agents with evidence | Met | `security-reviewer` sub-agent; reports posted on #60, #61 and #62 |
| Parallel worktrees | Met | `docs/project3/evidence/worktrees.md`; #60–#66 were developed in parallel worktrees |
| 2+ PRs with writer/reviewer, C.L.E.A.R. and AI disclosure | Partial | Haomiao's C.L.E.A.R. reviews are on Togzhan's #33 and #52–#55. Writer (Claude) plus security-reviewer agent on #60–#62. **Togzhan has not reviewed any of Haomiao's PRs; review was requested on #57–#59** |

## Testing & TDD (30)

| Requirement | Status | Evidence / gap |
|---|---|---|
| RED→GREEN→REFACTOR for 3+ features | Met | `(RED)` commits before implementation for HW4 rewards, #2, #3, #4, #20, #21, #22, #26 and #47 (`git log --grep "(RED)"`) |
| 70%+ coverage | Met | Main `749e0d7`, CI run 49161217724: **combined unit + integration gate 96.21% statements / 93.23% branches / 97.12% functions / 97.15% lines** (threshold 70%). The unit-only report from the `test` job is 71.86 / 68.71 / 67.62 / 72.53. See `evidence/coverage.md` |
| Unit + integration + E2E | Met | Vitest unit and integration tests; Playwright: 16 specs including tracker, annual fee and admin (#64, #67) |

## CI/CD & Production (35)

| Stage | Status | Evidence |
|---|---|---|
| Lint (ESLint + Prettier) | Met | `lint` job |
| Typecheck | Met | `typecheck` job |
| Unit + integration | Met | `test`, `integration` jobs |
| E2E | Met | `e2e` job |
| Security (npm audit, Gitleaks) | Met | `audit` and `gitleaks` jobs, plus the pre-commit Gitleaks hook |
| AI review | Met | Verified 2026-12-13. **Root cause of the earlier failures:** the `ANTHROPIC_API_KEY` secret held a non-Anthropic credential. Diagnostic run 49162852321 (attempt 1) printed the API error 'Invalid API key' and classified the key's prefix as unrecognised, without printing the key. The owner replaced the secret with a new Console API key. Attempt 2 succeeded and posted a real review: https://github.com/stone-coding/cardwise-cs6983-p3/pull/68#issuecomment-7680277333. The temporary diagnostic PR #68 was closed unmerged, so `ai-review.yml` on main is unchanged |
| Preview deploy | Met | Fixed 2026-12-13: the Neon branch limit was the cause. See `evidence/vercel-previews.md`; #61 and #67 previews READY |
| Prod deploy | Met | Vercel production deploys from main; checked by the production-smoke workflow |
| 4+ security gates; OWASP in CLAUDE.md | Met | Gitleaks, npm audit, security-reviewer agent, and security criteria in the DoD; OWASP section in CLAUDE.md |

## Pair Process (25): largest risk

| Requirement | Status | Evidence / gap |
|---|---|---|
| 2 sprint plannings | **Human** | `sprint-1/PLANNING.md` exists. **`sprint-2/PLANNING.md` meeting record is unfilled**; #57 (Sprint 2 ownership) is waiting for Togzhan |
| 2 retrospectives | **Human** | **Both `RETROSPECTIVE.md` files are empty templates ("NOT YET HELD")** |
| 3+ standups per sprint per partner | **Human** | **All 12 entries in `sprint-1/STANDUPS.md` and `sprint-2/STANDUPS.md` are blank on main.** Each partner must write their own entries with the actual dates; they must not be backdated |
| Branch-per-issue with PR reviews | Partial | Branch per issue: Met. Reviews: one direction only (see above) |
| Contribution balance | Risk | Commits on main: about 168 by Haomiao (two git identities) and 17 by Togzhan. The rubric allows a ±10% individual adjustment. Togzhan's #33, #54 and #55 are open |

## Documentation & Demo (15)

| Requirement | Status | Evidence / gap |
|---|---|---|
| README with Mermaid | **Pending merge** | Written in #58 (with MIT `LICENSE`). Main still has the starter README |
| Thumbnail | Pending merge | `docs/project3/showcase/thumbnail.png` in #59. Its raw URL only works after #59 merges |
| Blog post (pair, published) | Human | Not started in the repo |
| Video 5–10 min | Human | Script in `DEMO_SCRIPT.md` (#59) |
| Reflections, 500 words each | Human | Each partner writes their own |

## Outstanding human actions (in priority order)

1. ~~Fix the AI review key~~: done 2026-12-13 (see the CI/CD table).
2. **Both:** write your own standups (3 per sprint each) with the actual dates, then hold and record both retrospectives and the Sprint 2 planning record.
3. **Togzhan:** review #57–#59 (and ideally any of #60–#67 after the fact, using C.L.E.A.R.). Decide on and merge #33, #54 and #55.
4. **Both:** publish the blog post, record the video, and write your reflections.
5. **Haomiao:** after #59 merges, check that the thumbnail raw URL loads, then submit the Showcase form and Canvas.
6. **Optional housekeeping:** the Neon branches for merged #61 and #67 now count toward the 10-branch limit (9 of 10 used). Delete them in the Neon console before opening new PRs.

## 2026-12-15 09:00 PST fallback (if Togzhan has not reviewed #57–#59)

- [ ] Check the status of #57, #58 and #59 (reviews, CI, preview) and report it to Haomiao.
- [ ] **Haomiao decides** for each PR: keep waiting, or merge with a recorded DoD exception comment (the same wording as #60–#67, with the partner-approval box left unchecked). Claude does not merge these without that decision.
- [ ] If merged: check that the README and `LICENSE` are on main, that the thumbnail raw URL returns the image, and that production smoke is green for the merge commit.
- [ ] #57 records Sprint 2 ownership *for partner confirmation*. If merged without Togzhan, the doc must still say the ownership is unconfirmed.
- [ ] Submission target: 2026-12-15 12:00 (hard deadline 2026-12-16 02:59).
