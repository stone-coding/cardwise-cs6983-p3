# Vercel preview "Resource provisioning failed": root cause and fix (2026-12-13)

All observations were collected through the Vercel connector (read-only, plus the redeploys listed below) and in the Neon console in the owner's browser. No env values were read. Production configuration was not changed.

## Symptom

Every preview deployment created for a **new** Git branch from the `docs/14-clear-verification` push (`dpl_4VQQUV…`) onwards ended in `state: ERROR` with "Resource provisioning failed" and **zero build events**. It never cloned or ran `npm install`. This affected:

| Branch | PR | Failed deployment(s) |
|---|---|---|
| docs/14-clear-verification | #56 | `dpl_4VQQUV…` |
| docs/19-sprint2-ownership | #57 | `dpl_D96cMK…` |
| docs/28-readme-architecture | #58 | `dpl_2K6Yea…` |
| docs/30-demo-submission | #59 | `dpl_6HnTJD…`, `dpl_267GWr…` |
| feat/20-bonus-tracker | #60 | `dpl_F8nDDx…` |
| feat/21-annual-fee-analyzer | #61 | `dpl_HkKsNz…` |
| feat/22-admin-catalog | #62 | `dpl_24QKh5…`, `dpl_EVT6Cf…` |
| test/23-coverage-gate | #63 | `dpl_6PJtzN…` |
| test/24-playwright-e2e | #64 | `dpl_FzS5vG…` |
| ci/25-ai-pr-review | #65 | `dpl_7CNCXt…` |
| ci/26-production-smoke | #66 | `dpl_BKaBug…` |

Successful deployments in the same period, for comparison:
- **Production (`main`)** was READY every time, for example `dpl_BwGQiN…` at `8b1a6dd`. It uses the Neon `main` branch and does not create a new one.
- **Previews for branches that already had a Neon branch** stayed READY: `feat/5-card-comparison` (#55), `feat/6-cpp-ui` (#54) and `feat/9-review-pr-skill` (#33). These reuse their existing `preview/<branch>` Neon branch.

The pattern held for every deployment: if a preview needed a **new** Neon branch, it failed; if it reused one, it worked.

## Root cause (confirmed)

The Neon integration (`cardwise-db`, project `jolly-butterfly-56166336`, **Free plan**) is set to "create a branch for each Preview deployment". The Neon console Branches page showed **10 branches** and the banner "Branch limit reached. Remove unused branches or upgrade your plan." (screenshot `vercel-previews/01-neon-branch-limit-reached.jpg`).

The 10 branches were `main` (production) plus nine `preview/*` branches. Six of them belonged to PRs that were already merged (#44, #49, #50, #51, #52, #53). Neon only deletes a preview branch automatically when **all** Vercel deployments that use it are deleted. Old preview deployments are kept, so these branches were never cleaned up.

## Fix (smallest, reversible in effect, approved by the owner)

With the owner's explicit approval in chat, the six preview branches of **merged** PRs were deleted one at a time in the Neon console. Each confirmation dialog was checked against the approved name before deleting:

| Deleted Neon branch | PR (merged) |
|---|---|
| preview/docs/47-oauth-verification | #51 |
| preview/docs/48-privacy-terms | #49 |
| preview/feat/10-playwright-mcp | #52 |
| preview/feat/17-vercel-preview | #44 |
| preview/feat/47-google-oauth | #50 |
| preview/fix/12-stop-hook-windows | #53 |

**Kept:**
- `main`, the production branch, untouched;
- the previews of the open PRs: `preview/feat/5-card-comparison` (#55), `preview/feat/6-cpp-ui` (#54) and `preview/feat/9-review-pr-skill` (#33).

After cleanup there were 4 of 10 branches (screenshot `vercel-previews/02-neon-after-cleanup.jpg`).

What was lost: test data in those merged-PR preview databases (preview sign-ins, wallets, sessions). Production data is unaffected. Nothing was purchased, and the Neon plan and Vercel project settings are unchanged.

## Verification

The previews of open PRs were redeployed through the Vercel connector, as a forced rebuild of the same commit (`source: redeploy`):

| PR | Branch | Redeploy | Result |
|---|---|---|---|
| #59 | docs/30-demo-submission @ `58d148f` | `dpl_9KDkrB…` | Provisioning passed and the build started. The build log shows `prisma migrate deploy` connecting to `neondb` on the new Neon branch, then `Running seed command`, `✓ Compiled successfully`, `Build Completed [44s]`, then **READY**. Browser smoke on the preview URL (signed in to Vercel): `/` renders, `/api/auth/providers` returns Google + GitHub with preview callback URLs, and `/optimizer` redirects to `/signin?callbackUrl=%2Foptimizer`. `/api/health` is 404 there as expected, because this branch predates #66 |
| #57 | docs/19-sprint2-ownership | `dpl_H6uoqQ…` | READY |
| #58 | docs/28-readme-architecture | `dpl_RRrecG…` | Provisioning passed; build in progress when this was committed (final status: the Vercel check on the PR) |
| #61 | feat/21-annual-fee-analyzer | `dpl_GycgAx…` | Provisioning passed; build in progress when this was committed (final status: the Vercel check on the PR) |

Previews for the merged PRs (#56, #60, #62–#66) were not rebuilt. Their code is in `main`, which production serves, and the production smoke verified it (run `49158035698`: `/api/health` reported `8b1a6dd…`; `/`, `/signin`, `/api/health` and `/api/auth/providers` returned 200; `/wallet` returned 307 to `/signin?callbackUrl=%2Fwallet`). Rebuilding them would only use up Neon branch slots.

## Preventing a recurrence

The Free plan allows 10 branches, which is 9 previews. Each new PR branch uses one until **all** of its Vercel deployments are deleted. Before opening more than about 5 new PR branches, delete the preview branches of merged PRs in the Neon console. The alternative is to delete those PRs' old preview deployments in Vercel, which also removes the Neon branch automatically.
