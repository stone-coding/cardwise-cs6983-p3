# Database: Prisma + PostgreSQL (#2)

## What exists
- `prisma/schema.prisma` and migration `prisma/migrations/20261206171205_init/`: User (role `USER | ADMIN`), Auth.js `Account` / `Session` / `VerificationToken`, `CardProduct` + `CardRewardRate` (integer basis points), `WalletCard` (composite key `userId + cardProductId`), `BonusTracker`.
- There are no payment-credential columns, and an integration test asserts that (A04).
- Seed: 10 fictional, as-of-dated cards in `src/lib/catalog/seed-data.ts`. The three HW4 cards keep their IDs and rates. Run with `npm run db:seed`.
- Repository: `getCatalogCards()` returns the HW4 `CardProduct` shape, so `optimizeRewards` takes it unchanged.

## Data model
```mermaid
erDiagram
  User ||--o{ Account : "OAuth accounts"
  User ||--o{ Session : sessions
  User ||--o{ WalletCard : owns
  User ||--o{ BonusTracker : tracks
  CardProduct ||--o{ CardRewardRate : "rates (bps)"
  CardProduct ||--o{ WalletCard : "in wallets"
  CardProduct |o--o{ BonusTracker : "optional card"
  User { string id PK  string email  Role role }
  CardProduct { string id PK  string name  int annualFeeCents  date asOfDate }
  CardRewardRate { string cardId PK  SpendCategory category PK  int rateBasisPoints }
  WalletCard { string userId PK  string cardProductId PK }
  BonusTracker { string id PK  string userId  int targetSpendCents  int spentCents  date deadline }
```

## TDD commits
| Step | Commit | Output |
|---|---|---|
| RED | `33026be` | [`db/01-red.txt`](db/01-red.txt): fails because no Prisma schema exists ("Could not find Prisma Schema"); the db, seed and repository modules are also missing |
| GREEN | `a942eed` | [`db/02-green.txt`](db/02-green.txt): integration 10/10; unit tests unchanged at 94/94 |
| REFACTOR | `29f151b` | [`db/04-refactor.txt`](db/04-refactor.txt): integration 10/10, no test files changed |

## Acceptance criteria evidence
- **Schema from scratch on an empty DB:** [`db/03-migrate-empty-and-seed-twice.txt`](db/03-migrate-empty-and-seed-twice.txt). A brand-new database, then `prisma migrate deploy` applies `20261206171205_init`. (`prisma migrate dev --name init` created that migration on an empty dev DB.)
- **Seed is idempotent:** the same file shows two seed runs giving 10 cards and 22 rate rows. The integration test "is idempotent" also compares full rows.
- **Catalog query returns dining/groceries/travel/other rates:** covered by integration tests.
- **HW4 `optimizeRewards` tests pass unchanged:** 94/94, and no HW4 test file was modified.

## Environment variables (names only)
- `DATABASE_URL`: app and Prisma CLI connection string. Stored in `.env` locally, in Vercel per environment, and in GitHub secrets if needed.
- `TEST_DATABASE_URL`: optional override for integration tests. The default is the local Docker `cardwise_test` database.

## Security notes
- Least privilege: in Neon, the app uses a role that owns only the CardWise database. Migrations run through `prisma migrate deploy` in the deploy step, not at runtime.
- Prisma 7 refused an AI-invoked `prisma migrate reset` ("Prisma Migrate detected that it was invoked by Claude Code"). We kept that safeguard: integration setup uses the non-destructive `migrate deploy`, and only against databases whose names end in `_test`.

## Dependencies added (exact pins)
- `@prisma/client` 7.10.1, `@prisma/adapter-pg` 7.10.1, `pg` 8.23.1
- dev: `prisma` 7.10.1, `@types/pg` 8.20.0, `tsx` 4.23.15 (runs the TypeScript seed)
- `overrides.effect = 3.22.6`: `prisma@7.10.1` → `@prisma/config` pins `effect@3.20.0`, which is affected by GHSA-7589-6fvf-x4pw (high). 3.22.6 is the patched 3.x release. `npm audit --audit-level=high` reports 0 vulnerabilities, and the Prisma CLI, generate, migrate and seed were all re-verified.
