# Playwright E2E evidence (#24)

## Setup
- `@playwright/test` **1.66.0**, pinned exactly. It is the E2E tool planned in the course stack, and `npm audit` reports 0 vulnerabilities after installing it.
- `npm run test:e2e` builds the app for production (`next build && next start -p 3100`) and runs it against a **local `_test` PostgreSQL database**. The global setup refuses any other database (`assertSafeTestDatabaseUrl`), then runs `prisma migrate deploy` and the seed.
- **Sign-in:** the fixture creates a fresh `User` plus a real Auth.js `Session` row and sets the `authjs.session-token` cookie. The app's normal database-session lookup and server-side role checks run unchanged. There is no test-only auth route or bypass, and OAuth providers are never contacted (placeholder client ids). Users are deleted after each test, and their sessions and wallet cards cascade.
- **Browsers:** locally the installed Google Chrome (no download). In CI, Playwright's Chromium is installed by `npx playwright install --with-deps chromium`.
- **CI job `e2e`:** Postgres 17 service container, least-privilege workflow permissions (inherited `contents: read`). On failure it uploads the HTML report and traces as the `playwright-report` artifact.

## Covered flows (on main as of 97c13f9)
| Spec | What it proves |
|---|---|
| `auth.spec.ts` | Anonymous `/wallet` and `/optimizer` redirect to `/signin?callbackUrl=…`. A **forged session cookie is rejected**. A signed-in user reaches the wallet. |
| `wallet-optimizer.spec.ts` | Add cards → the optimizer recommends Dining Plus with **$4.00** estimated on a $100 dining purchase. An invalid amount (`1e3`) shows an error and no result. **One user's wallet is never shown to another user** (two browser contexts). The `@responsive` flow also runs at a **375px** viewport. |

The specs for `/tracker` (#20), `/annual-fee` (#21) and `/admin` (#22, a USER gets 403) are added once those PRs merge into main.

## Results
- Local, 2026-12-13: **8 passed** ([output](e2e/01-local-run.txt)). The first local run failed on an ambiguous `role=alert` selector, because Next's route announcer also has that role. I fixed the selector, not the app.
- CI: _record the `e2e` job URL from the PR._
