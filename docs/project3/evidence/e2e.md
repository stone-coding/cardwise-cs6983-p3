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

`m2-modules.spec.ts` (follow-up PR) adds the Milestone 2 modules:

| Flow | What it proves |
|---|---|
| Welcome Bonus Tracker | Create → progress 25% → spend past the target caps at **100%** with **$0.00 to go** → delete. Trackers are **private to their owner** (two contexts). Anonymous access is redirected to sign-in. Runs at 375px too. |
| Annual Fee Analyzer | Dining Plus with $3,000 dining, $1,000 other and a $50 benefit gives **$85.00** net. A negative amount is rejected by the server. |
| Admin catalog | A USER on `/admin` gets **HTTP 403**. An ADMIN adds a card, the card appears for users, then the admin archives it and **users can no longer add it**. |

This spec found the `/admin` 200-vs-403 status bug, fixed in #62 (`3f6b365`).

`compare-cpp.spec.ts` (Togzhan, branch `test/24-e2e-compare-cpp`) adds Card Comparison (#5) and the Travel Points Calculator (#6):

| Flow | What it proves |
|---|---|
| Card Comparison | Anonymous `/compare` redirects to sign-in. Dining Plus vs Flat Two shows the table with **Best** on Dining Plus's 4% dining rate and on Flat Two's **$0.00** fee (and not on the other cell). The same card twice shows the **duplicate error** and no table. At **375px** (`mobile-375` only) the table overflows **inside its scroll wrapper** while the page itself has no horizontal scroll. |
| Travel Points Calculator | Anonymous `/cpp` redirects to sign-in. $500 cash, $50 fees, 30,000 points and a 1.2¢ baseline give **1.50¢** and "Points are the better deal". A non-numeric cash price (`abc`) shows the cash-price error, marks the field `aria-invalid`, and shows no result. |

**Not TDD.** These are regression E2E tests for features that were already built and unit-tested with RED/GREEN/REFACTOR commits in #5 and #6 (see [card-comparison.md](card-comparison.md), [cpp-calculator.md](cpp-calculator.md)). They were written after the features, so they have no RED commit and passed on their first green run. To check that they can fail, I temporarily changed two expected values (`1.51¢` and "Best" on the $95.00 fee cell). Both tests failed with the expected received values (`1.50¢…`, `$95.00`). Then I reverted the changes, which were never committed.

**Two setup fixes were needed to run E2E on Windows with a native PostgreSQL** (both are test-only, and CI is unchanged):
- `7a44c5d`: `e2e/global-setup.ts` now runs `npx` through a shell on Windows. It failed with `spawnSync npx ENOENT` otherwise. This is the same fix as #69, which was merged into this branch for the integration setup.
- `c3e622f`: the sign-in fixture now writes `timezone('UTC', now())`. Prisma stores `DateTime` as `timestamp without time zone` holding UTC, but a bare `now()` is rendered in the server's TimeZone. On a local Postgres set to `America/Los_Angeles`, every fixture session was already 7 hours expired, so **all signed-in tests, including the existing ones, landed on `/signin`**. CI and Docker Postgres run in UTC, which is why CI never showed this.

## Results
- Local, 2026-12-13: **8 passed** ([output](e2e/01-local-run.txt)). The first local run failed on an ambiguous `role=alert` selector, because Next's route announcer also has that role. I fixed the selector, not the app.
- Local, 2026-12-13, with the Milestone 2 specs: **16 passed** ([output](e2e/02-local-run-m2-modules.txt)).
- Local, 2026-12-15, Windows 10 + native PostgreSQL (port 5432), with `compare-cpp.spec.ts` at `caab73f`: **23 passed, 1 skipped** ([output](e2e/03-local-run-compare-cpp.txt)). The skip is expected: the 375px scroll check runs only in the `mobile-375` project, where it passes. Command: `E2E_DATABASE_URL=<local *_test URL, port 5432> npm run test:e2e`.
- CI: _record the `e2e` job URL from the PR._

## Security review (compare-cpp)
The `security-reviewer` sub-agent reviewed `main...e87c798` on 2026-12-15 and found **no High or Medium findings** (verdict: approve). [Full report](e2e/security-review-compare-cpp.md).

| # | Severity | Finding | Triage |
|---|---|---|---|
| 1 | Low (A05) | The evidence showed the full local connection string, including the throwaway test password, where DoD asks for env vars by name only. | **Fixed.** This doc and the header line of `03-local-run-compare-cpp.txt` now name `E2E_DATABASE_URL` only. The Playwright output itself is unchanged. The local `cardwise` role is used only for local dev and test databases (the developer confirms this; it was not checked by the agent). |
| 2 | Info (A03) | `shell: true` on win32 for `execFileSync("npx", …)` in both global setups. | **Justified.** All arguments are fixed literals, and the database URL is passed through `env`, not the command line, so no external input reaches `cmd.exe`. The project runs Node 22, so the Node 24 deprecation (DEP0190) doesn't apply yet. |
| 3 | Info (A05) | The `db` fixture doesn't call `assertSafeTestDatabaseUrl` itself. | **Justified / follow-up.** This predates the branch. Playwright's global setup always runs first and refuses any non-local or non-`_test` database. I left it for Haomiao to decide, rather than change their fixture further in this PR. |
