# Production deploy and smoke stage evidence (#26)

## How production is deployed
- Vercel's Git integration builds every push to `main` with `vercel-build`, which runs `prisma migrate deploy`, then `prisma db seed` (insert-only), then `next build`. The result is promoted to **https://cardwise-cs6983-p3.vercel.app**.
- Production deployments are READY, for example `dpl_Bx9uMjBRAuwSvMHnaTmMBi3Sfq7R` for main `97c13f9` (Vercel API, 2026-12-13).

## Smoke stage (`.github/workflows/production-smoke.yml`)
1. **Wait for the deploy:** it polls `/api/health` until production reports the pushed commit (`VERCEL_GIT_COMMIT_SHA`) or 15 minutes pass. That proves the deploy of *this* commit finished. Vercel doesn't emit GitHub deployment events for this repo, so a `deployment_status` trigger would never fire.
2. **Smoke checks:** `/` returns 200 containing "CardWise"; `/signin` returns 200; `/api/health` returns ok; `/api/auth/providers` lists Google. Anonymous `/wallet` redirects to `/signin?callbackUrl=%2Fwallet`.
- **Permissions:** `contents: read` only. It uses no secrets.
- **`/api/health`** (TDD: RED `12b64de`, GREEN `bd4bf6d`) returns only `{status, commit}`. Any value that isn't a 40-character hex SHA is replaced with `null`, so no other environment value can leak. It sends `Cache-Control: no-store`.

## The 8 CI/CD stages
| # | Stage | Where |
|---|---|---|
| 1 | lint | `ci.yml` → `lint` |
| 2 | typecheck | `ci.yml` → `typecheck` |
| 3 | unit tests + coverage artifact | `ci.yml` → `test` |
| 4 | integration tests + ≥70% coverage gate | `ci.yml` → `integration` (#23) |
| 5 | security (audit + gitleaks) | `ci.yml` → `audit`, `gitleaks` |
| 6 | E2E (Playwright) | `ci.yml` → `e2e` (#24) |
| 7 | AI PR review | `ai-review.yml` (#25) |
| 8 | deploy: Vercel preview per PR, production on main + smoke | Vercel + `production-smoke.yml` (#26) |

## Results
- One run with all stages green: _link the merge commit's checks and the `Production smoke` run here after #23–#26 merge._
- Known issue (human action): **Vercel preview deployments fail** with "Resource provisioning failed" before the build starts. This affects PRs #56–#63. Production deploys of `main` are not affected. It probably comes from the per-preview Neon branch provisioning (for example a branch quota). Per the team's instruction, Claude did not change Neon or Vercel.
