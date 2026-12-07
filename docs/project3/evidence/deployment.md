# Vercel + Neon deployment and preview evidence (#17)

All times are PST on 2026-12-06. Vercel project `cardwise-cs6983-p3` (team `stonehaomiaoshi-8972`, region `iad1`), production domain https://cardwise-cs6983-p3.vercel.app. Neon `cardwise-db` (Free plan) is connected through the Vercel Marketplace.

Each item below is labelled with how it is known:
- **Confirmed (API):** read by Claude through the Vercel connector (read-only calls plus the deployments Haomiao authorized)
- **Confirmed (owner):** observed by Haomiao in the Vercel, Neon or GitHub UI or in the browser
- **Inference:** a conclusion drawn from the confirmed facts

## 1. Configuration

| Item | How known | Result |
|---|---|---|
| Auth env vars | Confirmed (API, names only, never decrypted) | `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_REDIRECT_PROXY_URL` all exist for **Production and Preview** |
| Same `AUTH_SECRET` in both environments | Confirmed (owner) | One value entered for both. The values are write-only in the API, so this cannot be checked from outside. |
| DB env vars | Confirmed (API) | `DATABASE_URL` (pooled, used at runtime) and `DATABASE_URL_UNPOOLED` (used by the Prisma CLI through `prisma.config.ts`) are provided by the Neon integration for Production and Preview |
| Preview branching | Confirmed (owner) | Neon "create a branch for each Preview deployment" is enabled for Preview only |
| GitHub OAuth app for deployed environments | Confirmed (owner) | A separate app with callback `https://cardwise-cs6983-p3.vercel.app/api/auth/callback/github`; the local-dev OAuth app is unchanged |
| Deployment protection | Confirmed (API) | Vercel Standard Protection (`all_except_custom_domains`): preview URLs require a Vercel login |

## 2. Problem found and fixed: production 500

| Time | Observation | How known |
|---|---|---|
| 10:47 | First production deploy of `main` (`dpl_4FCJFu…`) built with `npm run build` | Confirmed (API, build log) |
| 10:53 | The Neon and auth env vars were added afterwards | Confirmed (API, env `createdAt`) |
| 11:05 | `GET /api/auth/providers` on production returned **500**; the runtime log shows `Error: DATABASE_URL is not set` | Confirmed (API, runtime log) |
| 11:06 | Redeployed `main` to production (`dpl_CgoY4r…`, same commit `e2f3817`); no code change | Confirmed (API) |
| 11:08 | `GET /api/auth/providers` returns **200** with GitHub and callback `https://cardwise-cs6983-p3.vercel.app/api/auth/callback/github` | Confirmed (API) |

**Cause:** env vars apply only to builds that start after they are set. **Inference:** this is consistent with the timestamps, and the redeploy alone fixed it.

## 3. Preview builds for PR #44

| Deployment | Trigger | Build log (Confirmed, API) |
|---|---|---|
| `dpl_9Ky818…` @ `9aa65db`, 11:06 | Created through the Vercel API | `Running "npm run vercel-build"` → `prisma migrate deploy`: "2 migrations found", applied `20261206171205_init` and `20261206180000_check_constraints`, "All migrations have been successfully applied" → `prisma db seed`: "Seeded curated card catalog" → `next build`: all 6 routes dynamic → READY |
| `dpl_4DuBAX…` @ `6710fc2`, 11:09 | Git push (`feat/17-vercel-preview`) | `vercel-build` → "No pending migrations to apply" → seed (insert-only, no changes) → READY. GitHub checks on PR #44: lint, typecheck, test, integration, audit, gitleaks and Vercel all pass. |

## 4. Database isolation

| Observation | How known |
|---|---|
| The Neon branch `preview/feat/17-vercel-preview` exists alongside the default production branch `main` | Confirmed (owner, Neon console) |
| The production `main` branch's `public` schema had **no business tables** after both preview builds ran their migrations | Confirmed (owner, Neon console) |
| The Vercel project-env API shows no branch-scoped `DATABASE_URL` for `feat/17-vercel-preview` | Confirmed (API) |

**Inference:** both preview builds migrated and seeded the Neon preview branch, not production. Production was untouched until #44 merged. The Neon integration evidently supplies branch credentials to each deployment rather than as project-level env vars, which is why the API listing shows none. The second preview's "No pending migrations" means it reused the same per-git-branch database.

## 5. Manual verification on the preview (Confirmed, owner)

Haomiao verified this on the git-triggered preview https://cardwise-cs6983-p3-git-feat-17-verc-317b4c-stonehaomiaoshi-8972.vercel.app (`dpl_4DuBAX…`):
- [x] GitHub OAuth sign-in returned to the **preview** URL, signed in. This exercises `AUTH_REDIRECT_PROXY_URL` through production `/api/auth`.
- [x] The dashboard loaded.
- [x] Dining Plus added to the wallet persisted after a refresh (data in the preview Neon branch).
- [x] `/optimizer`, $100 dining: Dining Plus recommended at 4%, an estimated $4.00.

Haomiao captured screenshots locally. They are not committed here.

## 6. Production after merge (Confirmed, API)

PR #44 was merged with a merge commit (`dff1954`) after lint, typecheck, test, integration, audit, gitleaks and Vercel all passed on `f669165`. The same evidence was first posted on [PR #44](https://github.com/stone-coding/cardwise-cs6983-p3/pull/44#issuecomment-7463635082).

| Check | Result |
|---|---|
| Deployment | `dpl_8PboKvhPGPm9yU72MWnDqFJ1H4pj` @ `dff1954`, target production, created 11:31:54 and READY at 11:32:28, aliased to https://cardwise-cs6983-p3.vercel.app |
| Migrations (Neon `main`, db `neondb`) | `Running "npm run vercel-build"` → "2 migrations found"; applied `20261206171205_init` and `20261206180000_check_constraints`; "All migrations have been successfully applied." |
| Seed | "Seeded curated card catalog" (insert-only) |
| Runtime health | `GET /` → 200; `GET /api/auth/providers` → 200 with GitHub and the production callback URL |
| Runtime errors | None in the deployment's error/fatal logs |

**Inference:** the migrations were applied fresh in this production build. That matches §4: preview builds never touched the production branch.

## 7. Data survives a redeploy and preview isolation with real data (#47, Confirmed)

- **Redeploy:** `dpl_GpsM5Lf29paUrG7oPNJTmnwvksti` rebuilt commit `d0f571c` without the build cache. Migrations: "No pending migrations to apply". The seed is insert-only.
  - After it, the owner's Google user still had Dining Plus and the GitHub user still had Grocery Saver (Confirmed, owner).
- **Fresh Preview:** `dpl_FVwNLZqXmW7okZFZVUtbqbS5afND`.
  - The Neon branch `preview/docs/47-oauth-verification` started as a copy of production `main`, so its wallets matched production at first.
  - A Flat Two card added on the Preview did **not** appear in production, and was removed afterwards (Confirmed, owner + Neon console).
  - The OAuth callback was served by the preview deployment (Confirmed, runtime log).
- Details are in [`google-oauth.md`](google-oauth.md#manual-verification-2026-12-06-pst).
