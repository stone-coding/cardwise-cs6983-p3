# Coverage gate evidence (#23)

## What the gate does
- `npm run test:coverage:gate` runs **unit and integration tests in one Vitest run** against the PostgreSQL test database (`vitest.coverage.config.ts`, merged from `vitest.integration.config.ts`). It applies `prisma migrate deploy` first.
- Thresholds: **70%** for statements, branches, functions and lines. Below that, Vitest exits non-zero, and the CI `integration` job (a required check) fails.
- The CI job uploads the HTML/JSON report as the `coverage-combined` artifact. The `test` job still uploads the unit-only report as `coverage`.
- **Test DB safety:** integration runs use `TEST_DATABASE_URL`: the CI service container, or local Docker `cardwise_test` on port 5433. `assertSafeTestDatabaseUrl` refuses any database that is not on localhost or whose name doesn't end in `_test`. Production is never used.

## Scope (no hidden exclusions)
Counted in the gate: everything under `src/` (logic, repositories, server actions, auth guards, and server `page.tsx` files) **except**:

| Excluded | Why | Verified instead by |
|---|---|---|
| `src/app/**/!(page).tsx` (client components, layouts, `loading.tsx`, `error.tsx`, icons) | The Vitest node environment can't render React client components. Adding jsdom and RTL would mean new dependencies. | Playwright E2E (#24) |
| `src/auth.ts`, `src/proxy.ts`, `src/app/api/auth/**` | Auth.js and Next.js wiring. Their logic lives in `src/lib/auth/*`, which is tested. | `route-protection.test.ts`, `authorize.int.test.ts`, E2E |
| tests, `src/test/**`, `src/generated/**` | Not product code. | n/a |

For transparency, the same run measured over **all** of `src/` (no exclusions) gives 74.51% statements, 77.88% branches, 60.71% functions and 73.37% lines (local, 2026-12-13).

## Results

| Run | Statements | Branches | Functions | Lines | Tests |
|---|---|---|---|---|---|
| Local, branch `test/23-coverage-gate` on `origin/main` 97c13f9 ([output](coverage/01-gate-main.txt)) | 92.93% | 92.34% | 90.66% | 93.72% | 287 passed |
| Gate failure check: functions threshold raised to 95% ([output](coverage/02-gate-fails-below-threshold.txt)) | — | — | 90.66% < 95% | — | exit code 1 |
| CI run | _record the `integration` job URL and the `All files` line from its log after the PR's CI run_ | | | | |

Unit tests only (`npm run test:coverage`, same scope) cover about 65%. The rest comes from integration tests that exercise the repositories against the real database. That is why the gate measures both.

## Allow + deny integration coverage per protected resource (AC2)

| Resource | Allow path | Deny path | File |
|---|---|---|---|
| Role authorization | USER/ADMIN pass `authorize` | anonymous → UNAUTHENTICATED, USER on admin → FORBIDDEN, role read from DB | `src/lib/auth/authorize.int.test.ts` |
| Wallet | add/list/remove own cards | other user's wallet never returned or changed, unknown user rejected | `src/lib/wallet/wallet-repository.int.test.ts` |
| Bonus trackers (#20) | create/list/update/delete own | another user's tracker id → NOT_FOUND, unchanged (IDOR) | `src/lib/tracker/tracker-repository.int.test.ts` (PR for #20) |
| Admin catalog (#22) | ADMIN create/update/archive/restore | USER → FORBIDDEN, anonymous → UNAUTHENTICATED, demoted admin → FORBIDDEN, nothing changes | `src/lib/catalog/admin-repository.int.test.ts` (PR for #22) |

Page-level guard tests (guard runs before any data read) are in `src/app/**/page.test.ts`. Server-action authorization tests are in `src/app/**/actions.test.ts`.
