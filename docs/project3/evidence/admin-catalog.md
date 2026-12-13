# Admin catalog editor evidence (#22)

## TDD commits (merge without squashing)
| Cycle | RED | GREEN | REFACTOR | Output |
|---|---|---|---|---|
| 1. Input validation (`src/lib/catalog/validate.ts`): negative fee or rate, unknown category, kebab-case ID, real date, repeated fields or files | `38c1c3e` | `56733c1` | `eedd979` | `admin-catalog/01–03-*.txt` |
| 2. Admin repository (`admin-repository.ts`) and migration `20261213190000_catalog_admin_audit` (`archivedAt`, `updatedById`) | `303c8f6` | `5d2c030` | (cycle 4) | `04–05-*.txt` |
| 3. Server actions (`src/app/admin/actions.ts`) | `b50d906` | `d5b59e0` | (cycle 4) | `06–07-*.txt` |
| 4. `/admin` page and admin-only dashboard link | `0345411` | `c30762b` | `d9a107b` | `08–10-*.txt` |

## Acceptance criteria → tests
- **AC1, USER denied on every admin action (server-side):**
  - `admin-repository.int.test.ts` "denies a USER as FORBIDDEN and changes nothing" covers list, create, update, archive and restore. It also covers an anonymous caller and a demoted admin.
  - `actions.test.ts` checks UNAUTHENTICATED and FORBIDDEN for all four actions, with no write and no revalidate.
  - `page.test.ts` checks that `requireAdmin` throws before any catalog read, and returns 403 when the DB role is revoked.
- **AC2, invalid input rejected:** `validate.test.ts` (38 cases) and the validation table in `actions.test.ts`.
- **AC3, archive semantics:** `admin-repository.int.test.ts` "hides an archived card from new wallet additions but keeps existing wallets readable". An archived card is excluded from `getCatalogCards`, and `addWalletCard` returns UNKNOWN_CARD. The holder's `listWalletCards` and `optimizeWallet` still include it. Restore makes it visible again.
- **Audit fields:** `updatedById` and `updatedAt` are asserted on create and update. `archivedAt` is asserted on archive.
- **Seed:** the existing insert-only seed never overwrites admin edits (`seed.ts`, #2).

## Security review
- Raw report: [`admin-catalog/security-review.md`](admin-catalog/security-review.md). Run headless with the `security-reviewer` sub-agent on 2026-12-13. It found no High or Medium issues.

| # | Finding | Resolution |
|---|---|---|
| 1 | Check-then-write duplicate race → uncaught P2002 | **Fixed.** P2002 now maps to DUPLICATE_ID or DUPLICATE_NAME using the violated index name from the pg adapter's error metadata. Regression test: "reports DUPLICATE_ID, not a crash, when two admins create the same id at once". The first run of that test did reach the P2002 path, which my first mapping mislabelled as DUPLICATE_NAME. I corrected the mapping and the test passed 3 runs out of 3. |
| 2 | `rawFields` on a plain `{}` (`__proto__` key) | **Fixed.** It now uses `Object.create(null)`. |
| 3 | Admin edits apply immediately, with no history | Justified. This is the MVP's "minimal CRUD" scope. `updatedBy` and `updatedAt` record the last change. |
| 4 | `revalidatePath("/", "layout")` is broad | Justified. Catalog edits are rare, and every module reads the catalog. |
| 5 | No real USER session tested against `/admin` | Planned for E2E (#24). Unit and integration denial tests exist at every layer. |

## Checks (local, 2026-12-13)
`npm test`, `npm run test:integration`, `npm run typecheck`, `npm run lint` and `npm run build` all pass. `/admin` builds as a dynamic route. `prisma migrate diff` from the migrated test DB to `schema.prisma` is empty. The manual browser check and the CI run are still to be recorded on the PR.

## E2E finding: HTTP status for non-admins (fixed)
- Playwright (#24), running against the integrated tree, showed a signed-in USER on `/admin` getting **HTTP 200**. The page showed only Next's 403 screen, and no admin data was rendered or read.
- **Cause:** the route-level `loading.tsx` wraps the page in a streaming Suspense boundary, so the 200 status is already sent before `requireAdmin` calls `forbidden()`.
- **Fix:** removed `src/app/admin/loading.tsx`. The forms keep their own pending states ("Saving…", "Working…").
- **Result:** the same E2E test then returned **403** with a fresh production build. Output before the fix: `admin-catalog/12-e2e-403-before.txt`. After: `admin-catalog/13-e2e-403-after.txt`.
