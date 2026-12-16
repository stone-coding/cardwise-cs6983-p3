# CardWise: Credit Card Rewards Optimizer

CardWise helps people who hold several credit cards decide which card to use for a purchase, compare cards, value travel points, track welcome-bonus spending, and check whether an annual fee pays for itself. It never connects to a bank. It stores only the card _products_ a user holds, never card numbers, CVV or bank credentials.

- **Production:** https://cardwise-cs6983-p3.vercel.app
- **Repository:** https://github.com/stone-coding/cardwise-cs6983-p3
- **Demo video (full, 5–10 min):** https://youtu.be/L_BieSJiRL4
- **Showcase video (3 min):** https://www.youtube.com/watch?v=U8ZElJjD12s
- **Slides:** https://docs.google.com/presentation/d/12DSgZgMo_1pr6igWEMTiYRuxgIyF1X4Q6tYCd-iD9gE/edit?usp=sharing
- **Technical blog (Medium):** https://medium.com/@stone.haomiao.shi/building-cardwise-with-claude-code-from-ai-assisted-development-to-production-7df089e93776
- **Team:** Haomiao Shi and Togzhan Usseiin (Northeastern CS 6983, Project 3)

> All reward figures are **estimates**. Card names are fictional, and rates and fees are simplified, illustrative values with an as-of date. They do not model spending caps, merchant-category nuances, activation or issuer terms. CardWise is not financial advice.

## Features

| Module                         | Route         | What it does                                                                         |
| ------------------------------ | ------------- | ------------------------------------------------------------------------------------ |
| Rewards Optimizer              | `/optimizer`  | Ranks the cards in your wallet by estimated reward for a purchase amount and category |
| Wallet                         | `/wallet`     | Add or remove the card products you hold (product IDs only)                          |
| Card Comparison                | `/compare`    | Side-by-side comparison of 2–3 catalog cards (annual fee, rates, bonus, benefits)    |
| Travel Points (CPP) Calculator | `/cpp`        | Cents per point for a redemption, optionally compared with your own baseline         |
| Welcome Bonus Tracker          | `/tracker`    | Track a bonus spending target and deadline; progress is capped at 100%               |
| Annual Fee Analyzer            | `/annual-fee` | Estimated rewards + benefits you actually use − annual fee                           |
| Admin catalog                  | `/admin`      | Admin-only maintenance of the curated card catalog                                   |

Every page except the home page, `/signin`, `/privacy` and `/terms` requires sign-in. Admin pages return HTTP 403 to signed-in non-admins.

> **Status:** each module lands through its own PR, and a route is live on production only once that PR is merged. [`docs/project3/RUBRIC_TRACKER.md`](docs/project3/RUBRIC_TRACKER.md) tracks the status of each one.

**Roles:** `USER` (default for every new account) and `ADMIN`. The role is always read from the database on the server, never from the client or a cached session claim.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser"]
    UI["React 19 pages<br/>(server + client components)"]
  end

  subgraph Vercel["Vercel (Next.js 16 App Router)"]
    Proxy["proxy.ts<br/>optimistic cookie check"]
    Pages["Pages and server actions<br/>/optimizer /wallet /compare /cpp<br/>/tracker /annual-fee /admin"]
    Guards["Data-access guards<br/>requireUser · requireAdmin · authorizeRequest"]
    Domain["Pure domain logic (src/lib)<br/>rewards · cpp · comparison · tracker<br/>annual-fee · catalog validation"]
    Repo["Repositories<br/>wallet · tracker · catalog<br/>(user-scoped queries)"]
    AuthJS["Auth.js v5<br/>database sessions"]
  end

  subgraph External["External services"]
    OAuth["Google / GitHub OAuth"]
    Neon[("Neon PostgreSQL<br/>via Prisma 7")]
  end

  UI --> Proxy --> Pages
  Pages --> Guards --> AuthJS
  AuthJS <--> OAuth
  AuthJS --> Neon
  Pages --> Domain
  Pages --> Repo --> Neon
  Repo --> Domain
```

```mermaid
flowchart LR
  PR["Pull request"] --> CI["GitHub Actions CI<br/>lint · typecheck · unit + coverage<br/>integration (Postgres) · E2E (Playwright)<br/>npm audit · gitleaks · AI review"]
  PR --> Preview["Vercel preview deploy<br/>(Neon branch database)"]
  CI --> Merge["Merge to main<br/>(merge commit, never squash)"]
  Merge --> Prod["Vercel production deploy<br/>prisma migrate deploy + seed + next build"]
```

**Design decisions** (more in [`CLAUDE.md`](CLAUDE.md)):

- **Pure domain logic.** Reward, CPP, comparison, tracker and annual-fee math lives in framework-free functions in `src/lib/`, with no I/O. Pages and actions call these functions and never duplicate the math.
- **Integer cents.** Dollar input is converted to cents once, at the boundary, and formatted only for display.
- **Result objects, not exceptions,** for user-input errors. The UI maps error codes to messages.
- **Server-side authorization (OWASP A01).** Every protected page and server action calls a guard. Per-user data (wallet, trackers) is always queried with the session user's ID, never an ID from the client.
- **Defense in depth.** Database `CHECK` constraints reject impossible money values even if a validator is bypassed.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript 5 (strict) · Tailwind CSS 4 · PostgreSQL (Neon) · Prisma 7 · Auth.js v5 (Google and GitHub OAuth, database sessions) · Vitest 5 · Playwright · GitHub Actions · Vercel

## Local setup

**Prerequisites:** Node 22 (`nvm use 22`), Docker, and [gitleaks](https://github.com/gitleaks/gitleaks), which the pre-commit hook requires.

```bash
# 1. Postgres in Docker on port 5433, with a dev and a test database
docker run -d --name cardwise-pg -e POSTGRES_USER=cardwise -e POSTGRES_PASSWORD=cardwise -e POSTGRES_DB=cardwise_dev -p 5433:5432 postgres:17-alpine
docker exec cardwise-pg psql -U cardwise -d cardwise_dev -c "CREATE DATABASE cardwise_test;"

# 2. Install (also runs `prisma generate` and enables the git hooks)
npm install

# 3. Create .env (gitignored); see the table below. For example:
#    DATABASE_URL="postgresql://cardwise:cardwise@localhost:5433/cardwise_dev"

# 4. Apply migrations and seed the curated catalog
npm run db:migrate
npm run db:seed

# 5. Run the app
npm run dev        # http://localhost:3000
```

- **Credentials.** `cardwise`/`cardwise` are throwaway values for a local container only.
- **`DATABASE_URL_UNPOOLED`.** Do not set it locally, because the Prisma CLI prefers it over `DATABASE_URL`.
- **Signing in locally.** Create your own development GitHub OAuth app or Google client, with the callback URL `http://localhost:3000/api/auth/callback/<provider>`.

New accounts are `USER`s. To try the admin pages locally, promote your own account in the dev database:

```bash
docker exec cardwise-pg psql -U cardwise -d cardwise_dev -c "UPDATE \"User\" SET role='ADMIN' WHERE email='<your-email>';"
```

### Local setup on Windows (without Docker)

Uses native [PostgreSQL for Windows](https://www.postgresql.org/download/windows/) on its default port **5432**, not Docker on 5433.

1. **Databases.** Open *SQL Shell (psql)* as the `postgres` superuser and run:

   ```sql
   CREATE USER cardwise WITH PASSWORD 'cardwise';
   CREATE DATABASE cardwise_dev OWNER cardwise;
   CREATE DATABASE cardwise_test OWNER cardwise;
   CREATE DATABASE cardwise_e2e_test OWNER cardwise;
   ```

2. **GitHub OAuth app.** Create your own app for localhost: Homepage URL `http://localhost:3000`, callback URL `http://localhost:3000/api/auth/callback/github`. Google sign-in is optional.
3. **`.env`** (gitignored, never commit it): set `DATABASE_URL` to `postgresql://cardwise:cardwise@localhost:5432/cardwise_dev`, plus `AUTH_SECRET`, `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`. Generate `AUTH_SECRET` with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. **Install, migrate, seed, run:**

   ```powershell
   npm install
   npx prisma migrate deploy
   npm run db:seed
   npm run dev        # http://localhost:3000
   ```

5. **Tests.** The integration and E2E configs fall back to port 5433 and do not read `.env`, so set the URLs in the shell first:

   ```powershell
   $env:TEST_DATABASE_URL = "postgresql://cardwise:cardwise@localhost:5432/cardwise_test"
   npm run test:integration
   $env:E2E_DATABASE_URL = "postgresql://cardwise:cardwise@localhost:5432/cardwise_e2e_test"
   npm run test:e2e
   ```

- **Worktrees.** Each new git worktree needs its own `npm install` and its own copy of `.env`.
- **Line endings.** With `core.autocrlf=true`, local `npm run lint` can report Prettier errors on files you did not change (Prettier expects LF). CI is the source of truth.
- **`npx`/`npm` spawn errors.** On Windows these need a shell. The fixes are in #53 (Stop hook), #69 (integration global setup) and #75 (E2E global setup).

## Environment variables

Names only. Values live in `.env` (gitignored) locally, and in Vercel → Settings → Environment Variables for Preview and Production. Never commit values. `.env.example` holds placeholders only.

| Name                                   | Used for                                                                  | Local           | Vercel Preview                                   | Vercel Production         |
| -------------------------------------- | ------------------------------------------------------------------------- | --------------- | ------------------------------------------------ | ------------------------- |
| `DATABASE_URL`                         | Pooled Postgres URL used by the app at runtime                            | Docker Postgres | Neon preview branch (integration)                | Neon `main` (integration) |
| `DATABASE_URL_UNPOOLED`                | Direct URL for the Prisma CLI (`migrate deploy`, seed)                    | do not set      | Neon (integration)                               | Neon (integration)        |
| `TEST_DATABASE_URL`                    | Integration tests (local `*_test` DB only)                                | optional        | —                                                | —                         |
| `AUTH_SECRET`                          | Auth.js session and state encryption                                      | own value       | **same value as Production**                     | shared with Preview       |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth                                                              | local OAuth app | deployed OAuth app                               | deployed OAuth app        |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth (one Web client; redirect URIs for localhost and production) | same client     | same client (through the redirect proxy)         | same client               |
| `AUTH_REDIRECT_PROXY_URL`              | Lets preview URLs sign in through the production callback                 | —               | `https://cardwise-cs6983-p3.vercel.app/api/auth` | same                      |

## Testing

```bash
npm test                   # unit tests (Vitest)
npm run test:coverage      # unit tests + v8 coverage report in ./coverage
npm run test:integration   # integration tests against the LOCAL cardwise_test database
npm run lint               # ESLint (--max-warnings=0) + Prettier check
npm run typecheck          # tsc --noEmit
npx vitest run src/lib/rewards/optimizer.test.ts   # a single file
```

- **Strict TDD.** Features are built in RED → GREEN → REFACTOR commits, with failing tests committed first. PRs are merged with merge commits, so that history stays visible.
- **Integration tests** run real Prisma queries. Before the suite runs, they apply the migrations with `prisma migrate deploy`. They refuse to run unless the database is local and its name ends in `_test`.
- **What the tests check:** money is checked to exact cents. Invalid input, empty states, ties, cross-user (IDOR) access and non-admin denial are all covered.

## CI/CD and deployment

- **CI.** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every PR and every push to `main`.
  - The required checks on `main` are lint, typecheck, test (with coverage), integration (Postgres service container), `npm audit --audit-level=high` and gitleaks.
  - Actions are pinned to commit SHAs, and the workflow has read-only `contents` permission.
- **Preview.** Vercel builds a preview deployment for each PR, with its own Neon branch database.
- **Production.** Merging to `main` deploys production. The build runs `npm run vercel-build` (`prisma migrate deploy && prisma db seed && next build`). Details: [`docs/project3/evidence/deployment.md`](docs/project3/evidence/deployment.md).
- **Security gates:**
  - gitleaks (pre-commit hook and CI)
  - `npm audit` in CI
  - the `security-reviewer` sub-agent on PRs
  - the security Definition of Done ([`docs/project3/DEFINITION_OF_DONE.md`](docs/project3/DEFINITION_OF_DONE.md) §3)
  - OWASP guidance in `CLAUDE.md`

## Claude Code workflow

This project is also a record of AI-assisted engineering with Claude Code:

- [`CLAUDE.md`](CLAUDE.md) with `@imports`
- skills (`/add-feature`, `/review-pr`)
- hooks (`.env` guard, format-on-edit, Stop test gate)
- the `security-reviewer` sub-agent
- GitHub and Playwright MCP servers via [`.mcp.json`](.mcp.json)
- parallel git worktrees
- writer/reviewer PRs with C.L.E.A.R. reviews and AI disclosure

The evidence for each one is indexed in [`docs/project3/EVIDENCE_INDEX.md`](docs/project3/EVIDENCE_INDEX.md).

## Project documents

| Document                                                                     | Purpose                                                                                   |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [`docs/MVP_SCOPE.md`](docs/MVP_SCOPE.md)                                     | Frozen five-module scope and constraints                                                  |
| [`docs/project3/DEFINITION_OF_DONE.md`](docs/project3/DEFINITION_OF_DONE.md) | DoD, security gate, C.L.E.A.R., AI disclosure                                             |
| [`docs/project3/MASTER_PLAN.md`](docs/project3/MASTER_PLAN.md)               | Plan and per-feature workflow                                                             |
| [`docs/project3/RUBRIC_TRACKER.md`](docs/project3/RUBRIC_TRACKER.md)         | Rubric items, owners, status and evidence                                                 |
| [`docs/sprints/`](docs/sprints/)                                             | Sprint planning, standups, retrospectives                                                 |
| [`docs/assignments/`](docs/assignments/)                                     | Working copies of the assignment requirements (check Canvas for the authoritative text) |

## License

[MIT](LICENSE) © 2026 Haomiao Shi and Togzhan Usseiin
