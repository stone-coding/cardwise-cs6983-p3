# UI polish and accessibility evidence (#27)

Owner: Togzhan (PR #57 Sprint 2 ownership). Branch `feat/27-ui-polish`, based on `main` at `e08a3d4`.
Time-boxed to about 2 hours. Written with Claude Code (Opus 5.5); see the PR's AI disclosure.

## 1. Audit (read-only, before any change)
A static audit of all 11 pages on `main` (`/`, `/optimizer`, `/wallet`, `/compare`, `/cpp`, `/tracker`, `/annual-fee`, `/admin`, `/signin`, `/privacy`, `/terms`) produced a 16-item gap table. The owner approved this scope:

| # | Gap | Fix | Commit(s) |
|---|---|---|---|
| 1 | No consistent navigation; module pages link nowhere but the logo | `Main` nav in the header for signed-in users: Dashboard, five modules, Wallet, plus Admin for admins (display only; `requireAdmin` remains the check). `aria-current="page"`, wraps at 375px | `0da0a85` (RED) → `e1c3584` (GREEN) → `5216e40` |
| 3 + 8 | Input borders `slate-300` ≈ 1.5:1 (WCAG 1.4.11 needs 3:1). Default placeholders ≈ 3.3:1 | Shared `inputClass` in `src/app/ui.ts`: `border-slate-500`, `placeholder:text-slate-500`. Admin "Uses Other" placeholder became a visible hint linked with `aria-describedby` | `7937d69` |
| 4 | Every page titled just "CardWise" (WCAG 2.4.2) | Title template `%s · CardWise` plus a title per page | `4f9fe8e` |
| 5 | `forbidden()` showed Next's bare page; no 404 or root error page | `forbidden.tsx`, `not-found.tsx` and root `error.tsx`, each with a link back to the dashboard | `8501b5e`, `84d6f31` (see §4) |
| 9 | Only the browser's default focus indicator | One global `:focus-visible` outline in `globals.css` | `66bee61` |
| 10 | Dashboard listed Wallet between modules 3 and 4; intro and sign-in copy described only the optimizer | Five modules first, in scope order, then a separate wallet link; new intro and anonymous copy | `94e4c0c` (RED) → `1d1abe0` (GREEN) |
| 11 | `/annual-fee`: browser validation bubble instead of the app's message; no pre-submit or empty-catalog state | `noValidate` (the server still validates), pre-submit hint, empty-catalog message | `77ec3f2` (RED) → `4e52602` (GREEN) |
| 13 | Tracker update form could overflow at 375px | `flex-wrap` + `min-w-0` | `6a224e2` |
| 14 | 12px disclaimers at `slate-500` on `slate-50`, a marginal ≈ 4.6:1 | `text-slate-600` | `ff3eb1b` |
| 16 | Nothing enforced "no `dangerouslySetInnerHTML`" | `react/no-danger: "error"` (plugin already bundled with `eslint-config-next`; no new dependency). Verified with a throwaway probe file that failed lint and was then deleted | `fdd6582` |

**Already passing on `main`:** every input labelled; no `dangerouslySetInnerHTML`; dashboard links all five modules; `loading.tsx`/`error.tsx` on each module route; client-side errors announced with `role="alert"`/`aria-live`; the compare table scrolls inside a labelled region.

**Deferred (follow-ups in the PR):**
- 6: focus and success announcement after wallet and tracker mutations.
- 7: `aria-invalid` and reliable announcement of server-rendered errors on `/compare` and `/annual-fee`.
- 12: caption and `scope="col"` on the optimizer results table.
- 15: one shared route error/loading component.
- `/signin` title: the auth module is frozen (#47).

Item 2 (unifying page widths) was not in the approved scope.

## 2. TDD
| Cycle | RED | GREEN | Captured RED output |
|---|---|---|---|
| Nav links + `isActive` (`src/app/nav-links.ts`) | `0da0a85` | `e1c3584` | [`ui-polish/01-red-nav.txt`](ui-polish/01-red-nav.txt) (module did not exist yet) |
| Dashboard order and sign-in copy (`src/app/page.test.ts`) | `94e4c0c` | `1d1abe0` | [`ui-polish/02-red-dashboard.txt`](ui-polish/02-red-dashboard.txt) |
| Annual-fee states (`src/app/annual-fee/page.test.ts`) | `77ec3f2` | `4e52602` | [`ui-polish/03-red-annual-fee.txt`](ui-polish/03-red-annual-fee.txt) |

**Disclosed test change in a GREEN commit:** `1d1abe0` also changes the test's `hrefs()` collector. The shared `findElement` helper walks breadth-first, so with the new markup it listed the wallet link (shallower in the tree) before the module links. The order assertion was comparing tree depth, not page order. `hrefs()` now walks depth-first (document order). The assertion itself is unchanged.

There are no separate REFACTOR commits. `7937d69` and `ff3eb1b` are styling-only refactors that keep tests green.

## 3. Automated checks (local, 2026-12-15)
- `npm test`: **610 passed**. `npm run typecheck`, `npx eslint --max-warnings=0 .` and `npm run build` pass.
- **Prettier:** `npx prettier --check --end-of-line auto .` passes. Plain `npm run lint` fails locally only because `core.autocrlf=true` checks files out with CRLF; CI (Linux) is unaffected.
- **Playwright E2E: 26 passed** (desktop + `mobile-375`), including the new [`e2e/ui-polish.spec.ts`](../../../e2e/ui-polish.spec.ts). On every signed-in page, including a three-card comparison and `/admin`, it checks:
  - the `Main` nav landmark, and the `aria-current` link;
  - the unique title;
  - `documentElement.scrollWidth <= clientWidth`, i.e. no horizontal scroll at 375px.

  It also checks that anonymous pages fit and have no `Main` nav, the styled 403 (status 403) and 404 (status 404) pages, and that the dashboard links all five modules.
- **E2E run note (this Windows machine only).** The local Postgres on 5432 runs in `America/Los_Angeles`, so the fixture's `now() + 1 hour` sessions were already expired. The run used `?options=-c%20TimeZone%3DUTC` on `E2E_DATABASE_URL`. `global-setup.ts` hits `execFileSync("npx")` ENOENT on Windows, so the run migrated and seeded by hand and used a temporary untracked config without global setup. Both fixes are in PR #75. No test or app code was changed for this.

## 4. A regression found and fixed in this branch
`8501b5e` also added `src/app/admin/loading.tsx`. That Suspense boundary streams a 200 shell before `requireAdmin()` runs, so a signed-in non-admin got the "Access denied" page with **HTTP 200**. The existing #22 E2E test (`a regular user is refused with 403`) caught it. `84d6f31` removes the file. The 403 status is now asserted both by that test and by `ui-polish.spec.ts`.

## 5. Manual verification (Togzhan, 2026-12-15, `npm run dev`, real sign-in)
Screenshots in [`ui-polish/`](ui-polish/):

| File | What it shows |
|---|---|
| [`ui-polish-1.PNG`](ui-polish/ui-polish-1.PNG) | Dashboard at 375×667 (DevTools iPhone SE), signed in. The `Main` nav wraps onto two lines, "Dashboard" is marked current, and there is no horizontal scrollbar |
| [`ui-polish-2.PNG`](ui-polish/ui-polish-2.PNG) | `/wallet` at desktop width. Tab title "Your wallet · …", "Wallet" marked current, and the keyboard focus ring visible on the "Optimizer" nav link |
| [`lighthouse-1.PNG`](ui-polish/lighthouse-1.PNG) | Lighthouse Accessibility **100** for `http://localhost:3000/` at 375px (02:19:46) |
| [`lighthouse-2.PNG`](ui-polish/lighthouse-2.PNG) | Lighthouse Accessibility **100**. The report header names `http://localhost:3000/cpp` (02:21:15), but the viewport behind it shows `/compare`, so this screenshot is evidence for `/cpp` only |

Lighthouse checks only an automated subset. Both reports list 10 "additional items to manually check".

Checklist results:

| Check | Pages | Result |
|---|---|---|
| 375px: nav wraps, no sideways scroll | `/`, `/compare`, `/cpp`, `/tracker`, `/annual-fee` | OK |
| Keyboard focus ring visible when tabbing | `/`, `/wallet` | OK |
| Unknown URL shows the styled 404 page | `/nope` | OK |
| Submitting without a card shows the app's own message, not a browser bubble | `/annual-fee` | OK |
| Lighthouse accessibility | `/cpp` | 100 |

**Not checked by hand** (covered by E2E only): 375px on `/optimizer`, `/wallet`, `/admin`, `/privacy`, `/terms` and `/signin`, and the HTTP 403 page for a non-admin on `/admin`. No screen-reader pass was done.

## 6. Security review
Raw report: [`agents-runs/security-review-issue-27.md`](agents-runs/security-review-issue-27.md). The `security-reviewer` sub-agent ran on 2026-12-15. It found **no Critical, High or Medium issues** and approves from a security standpoint.

Checks the agent could not run, done by the main session:
- `git diff --stat main...HEAD` over `src/auth.ts`, `src/lib/auth`, `src/app/signin`, `src/app/auth-status.tsx`, `src/proxy.ts`, `package.json`, `package-lock.json`, `.gitignore`, `.github` and `next.config.ts` is **empty**. The frozen auth module and the dependencies are untouched.
- `npm audit --audit-level=high`: **0 vulnerabilities**.
- The gitleaks pre-commit hook passed on every commit.

| # | Severity | Finding | Resolution |
|---|---|---|---|
| 1 | Info | Screenshots show the whole browser window, including personal tab titles and the profile avatar. No secrets | **Accepted by the owner:** committed uncropped. The tab titles are not sensitive and contain no secrets |
| 2 | Low | Root layout queries the DB through `getOptionalUser()`; there is no `global-error.tsx` for layout errors | **Justified, pre-existing.** `AuthStatus` in the same root layout already called `getOptionalUser()` on `main`, so a DB outage already fell through to Next's generic page, which discloses nothing. A `global-error.tsx` is listed as a follow-up |
| 3 | Info | `required` on the annual-fee `<select>` is inert under `noValidate` | **Kept on purpose:** it still exposes `aria-required` to assistive technology, and the server (`parseAnnualFeeQuery`) is the real check |
