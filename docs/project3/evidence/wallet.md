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

## What remains for the lead (after #3 merges)
1. **Server actions**, for example `src/app/wallet/actions.ts` with `"use server"`: `addCardAction(cardId: string)` and `removeCardAction(cardId: string)`. Each calls `const user = await requireUser()`, then `addWalletCard(getDb(), user.id, cardId)` or `removeWalletCard(...)`. Then call `revalidatePath("/wallet")` and `revalidatePath("/")`. Treat `cardId` as untrusted and check that it is a string; the repository checks it against the catalog allowlist.
2. **`/wallet` page** (`src/app/wallet/page.tsx`, a server component): `requireUser()`, then `getCatalogCards(getDb())` and `listWalletCards(getDb(), user.id)`. Render `<WalletManager catalog={…} walletCardIds={cards.map(c => c.id)} onAdd={addCardAction} onRemove={removeCardAction} />`.
3. **Optimizer page**: `requireUser()`, then `listWalletCards`, then `<RewardsOptimizer walletCards={cards} />`. An empty wallet shows guidance that links to `/wallet`. Without props, the component still falls back to the HW4 static catalog. Remove that fallback once the page requires sign-in. If you want the computation on the server, `optimizeWallet(getDb(), user.id, { amount: parseAmount(text) ?? NaN, category })` returns the same result objects.
4. Handle an `INVALID_USER` result (for example a deleted user with a stale session) by redirecting to sign-in.
5. A Playwright E2E flow (add a card, reload, see it, optimize) belongs to the E2E issue.

## Not verified here
- The UI components are type-checked and built (`npm run build`), but no route renders `WalletManager` until the lead wires `/wallet`. A manual browser check is still pending.
