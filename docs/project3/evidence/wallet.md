# Wallet persistence: Module 1 with a persistent user wallet (#4)

## What exists
- `src/lib/wallet/repository.ts`: Prisma-backed, user-scoped wallet built on the HW5 pure wallet functions (`addCard`, `removeCard`, `getWalletCardIds` in `src/lib/wallet/wallet.ts`). The pure functions decide every change (catalog allowlist, idempotent add, no-op remove). The repository only loads and persists `WalletCard` rows, and it validates card IDs against the **DB catalog** (`getCatalogCards`).
- `optimizeWallet` calls the unchanged HW4 `optimizeRewards` with the user's DB wallet and DB catalog rates. No reward math is duplicated.
- `src/app/wallet/wallet-manager.tsx` and an adapted `src/app/rewards-optimizer.tsx`: presentational, props-driven, and not wired to sessions yet.

## Exported API (`src/lib/wallet/repository.ts`)
```ts
addWalletCard(db: Db, userId: string, cardId: string): Promise<WalletResult>
removeWalletCard(db: Db, userId: string, cardId: string): Promise<WalletResult>
listWalletCards(db: Db, userId: string): Promise<WalletCardsResult>      // CatalogCard[] sorted by name
optimizeWallet(db: Db, userId: string, input: { amount: number; category: string }): Promise<WalletOptimizeResult>
```
The types live in `src/lib/wallet/types.ts`. The defined results are:
- Blank, whitespace-only, or non-existent `userId` → `{ ok: false, error: "INVALID_USER" }` from every function. Nothing is written.
- An unknown card ID on add → `UNKNOWN_CARD`. Nothing is written.
- Adding a card already in the wallet → `ok: true`. It stays one row (idempotent, `createMany … skipDuplicates`).
- Removing a card that is not in the wallet, including an unknown ID → `ok: true`, and the wallet is unchanged (a no-op).
- `optimizeWallet` passes the optimizer's result objects through: `INVALID_AMOUNT`, `INVALID_CATEGORY`, `EMPTY_WALLET`, and `best` / `isTie` for ties.

## TDD commits
| Step | Commit | Output |
|---|---|---|
| RED | `b5b9d23` | [`wallet/01-red.txt`](wallet/01-red.txt): the suite fails because `@/lib/wallet/repository` does not exist |
| GREEN | `a875f25` | [`wallet/02-green.txt`](wallet/02-green.txt): integration 36/36 (26 wallet + 10 catalog); unit 119/119 |
| REFACTOR | `f595ecf` | [`wallet/03-refactor.txt`](wallet/03-refactor.txt): integration 36/36, unit 119/119, and no test files changed |
| UI | `2e53a36` | `npm run build` and `npm run typecheck` pass, and unit tests stay 119/119 |

The HW4 optimizer tests and the HW5 wallet unit tests (`8761956` RED, `637bbf8` GREEN, `661226c` REFACTOR) are unchanged.

## Acceptance criteria → tests (`src/lib/wallet/wallet-repository.int.test.ts`)
| Criterion | Test |
|---|---|
| Wallet persists across sessions | "persists the card so a new Prisma client (a new session) still sees it" |
| Idempotent add | "is idempotent: adding the same card twice keeps one row" |
| Catalog allowlist (A03) | "rejects a card id that is not in the DB catalog … and writes nothing" (5 cases); "accepts catalog cards that exist only in the database" |
| Remove persists, and the not-in-wallet case is defined | "persists the removal"; "treats removing a card that is not in the wallet as a successful no-op" |
| IDOR / per-user scoping (A01) | "user B's add, remove, and list never see or change user A's wallet"; "optimizes only over the authenticated user's own cards" |
| Invalid user | "returns INVALID_USER for a blank user id" (2 cases); "… for a user id that does not exist, and writes nothing" |
| Ranking with the DB catalog, in exact cents | "ranks the user's wallet cards with DB catalog rates, in exact cents" |
| Determinism and ties | "reports every tied top card with a tie flag, independent of the order cards were added" (Dining Plus and Premium Dining both 4% dining in the seed) |
| Empty-wallet guidance | "returns EMPTY_WALLET when the user has no cards"; the UI shows a link to `/wallet` |
| Invalid input | "returns INVALID_AMOUNT for …" (0, −5, NaN, Infinity, 1,000,000.01); "returns INVALID_CATEGORY …" |
| UI details | "returns the catalog details the UI needs (name, annual fee, as-of date), sorted by name" |

The tests create their own users with random `@test.invalid` emails and delete only those users afterwards. A cascade removes their wallet rows. The tests never reset or wipe the database.

## Auth contract (#3 is not on this branch)
Every function takes the **authenticated** user's id as `userId`. The server-side `requireUser()` guard from #3 supplies it, and it must never come from the client: no form field, query parameter, or action argument. Because every query is keyed by that id, a user can reach only their own `WalletCard` rows. This branch does not create `src/lib/auth/**` and does not add next-auth.

## Wiring (done by the lead after #3)
- `709246b` merges `feat/3-auth`. `b211161` fixes an auth guard evaluation-order bug that the wiring exposed.
- `921e034` adds the server actions `addCardAction` and `removeCardAction` (`src/app/wallet/actions.ts`). The user id comes only from `authorizeRequest("USER")`. A non-string `cardId` is rejected, and the repository checks the catalog allowlist.
- It also adds the `/wallet` and `/optimizer` server pages behind `requireUser()`, each with `loading.tsx` and `error.tsx`. An `INVALID_USER` result redirects to sign-in. The empty wallet shows a link to `/wallet`. The HW4 static-catalog fallback was removed from `RewardsOptimizer`.
- After wiring: unit 144/144, integration 47/47, `npm run build` passes.

## Manual verification
Passed on 2026-12-06 at 09:46 PST (Haomiao): sign-in; adding two cards that persist after a refresh; a $100 dining estimate (Dining Plus $4.00, Everyday Cash $3.00, recommends Dining Plus); sign-out then redirect. See [`manual-verification-2026-12-06.md`](manual-verification-2026-12-06.md).

## Still out of scope here
- A Playwright E2E flow (add a card, reload, optimize) belongs to #24.

## Security-reviewer run and triage (#13 / #14)
Full report: [`agents-runs/security-review-issue-4.md`](agents-runs/security-review-issue-4.md). No Critical or High findings. The verdict was "approve, conditional on the server-action denial test" (#1), which has been added.

| # | Finding | Triage |
|---|---|---|
| 1 | No test that the wallet server actions deny unauthenticated calls | **Fixed:** `src/app/wallet/actions.test.ts` (8 tests) covers `INVALID_USER` with no DB write or revalidation, the user id taken only from the session, a non-string card id rejected before the DB, and no revalidation on rejection. These are characterization tests of existing behaviour. |
| 2 | `optimizeWallet` relies on `optimizeRewards` for amount and category bounds | **Verified:** `optimizeRewards` returns `INVALID_AMOUNT` and `INVALID_CATEGORY` and enforces the $1,000,000 cap. The HW4 suite covers 0, negative, NaN, Infinity, over the cap and unknown categories. The UI parses with the strict `parseAmount`. |
| 3 | `removeCard` has no allowlist check | **Accepted as recommended:** the delete is owner-scoped, so an unknown id is a no-op |
| 4 | `isOwner` redundant on the repository path | **Accepted:** defense in depth. The cross-user integration test is kept. |
| 5 | No rate limiting on the actions | **Deferred** past the MVP; the inputs are allowlisted |
