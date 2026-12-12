# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project context

CardWise is a Credit Card Rewards Optimizer for Northeastern CS6983. One repository serves three graded assignments: **HW4** (Claude Code workflow & TDD, due 2026-11-26 02:59), **HW5** (skills & MCP, due 2026-12-07 02:59), and **Project 3** (production app, due 2026-12-16 02:59). Requirement checklists and rubrics are in `docs/assignments/`.

**Current phase: Project 3, Sprint 1 (Milestone 1).** HW4 is finished: Haomiao built the pure Rewards Optimizer alone, before the pair formed. Project 3 is a pair project (Haomiao Shi + Togzhan Usseiin), pending professor confirmation. The plan, backlog (GitHub issues #1–#31), and rubric tracker are in `docs/project3/`. Work only on issues the team has accepted, one branch or worktree per issue (`feat/<issue#>-<slug>`), and follow the workflow in `docs/project3/MASTER_PLAN.md` §6. Sprint dates and owners are **proposed** until recorded in `docs/sprints/sprint-1/PLANNING.md`.

Never create, prefill, or backdate standups, retrospectives, reviews, or reflections. Those are human-authored.

Frozen scope, product context, and Definition of Done (imported):

@docs/MVP_SCOPE.md
@docs/PROJECT_PROPOSAL.md
@docs/project3/DEFINITION_OF_DONE.md

## Commands

Node is managed with nvm (`nvm use 22`). The Homebrew `node` on the owner's machine is broken.

```bash
npm install              # install exact-pinned deps
npm run dev              # Next.js dev server on http://localhost:3000
npm run build            # production build (also type-checks app routes)
npm run typecheck        # tsc --noEmit over the whole repo
npm test                 # vitest run (src/**/*.test.ts + .claude/hooks/**/*.test.mjs)
npm run test:watch       # vitest watch mode
npm run test:coverage    # unit tests + v8 coverage report in ./coverage
npm run lint             # eslint --max-warnings=0, then prettier --check (CI fails on any warning)
npx prettier --write <path>                         # fix formatting (docs/** and *.md are ignored)
npx vitest run src/lib/rewards/optimizer.test.ts   # run a single test file
npx vitest run -t "tie"                             # run tests whose name matches

# Database (Prisma 7 + PostgreSQL). Local Postgres runs in Docker on port 5433:
docker run -d --name cardwise-pg -e POSTGRES_USER=cardwise -e POSTGRES_PASSWORD=cardwise \
  -e POSTGRES_DB=cardwise_dev -p 5433:5432 postgres:17-alpine
docker exec cardwise-pg psql -U cardwise -d cardwise_dev -c "CREATE DATABASE cardwise_test;"
npm run db:migrate       # prisma migrate dev (reads DATABASE_URL from .env)
npm run db:seed          # insert-only curated-catalog seed (never overwrites existing cards)
npm run db:generate      # regenerate the client into src/generated/prisma (also runs on postinstall)
npm run test:integration # *.int.test.ts against a LOCAL *_test DB only (TEST_DATABASE_URL overrides the default)

# Secrets gate: `npm install` sets core.hooksPath=.githooks; the pre-commit hook needs gitleaks
brew install gitleaks     # then every commit runs `gitleaks git --pre-commit --staged` (fails closed)
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test (+ coverage artifact), integration (Postgres service), audit (`--audit-level=high`) and gitleaks on every PR. All six are required checks on `main`. Deploys use `npm run vercel-build` (migrate deploy, seed, build).

## Tech stack

- Next.js 16 (App Router) + React 19 + TypeScript 5 (`strict`)
- Tailwind CSS 4 via `@tailwindcss/postcss` (`@import "tailwindcss"` in `src/app/globals.css`; there is no `tailwind.config`)
- Vitest 5 (node environment): unit tests `src/**/*.test.ts`; integration tests `src/**/*.int.test.ts` (separate config, real Postgres)
- PostgreSQL + Prisma 7.10 (`prisma-client` generator, `@prisma/adapter-pg`, config in `prisma.config.ts`; Prisma 7 does not auto-load `.env`). Neon in deployed environments.
- Auth.js v5 (`next-auth@5.0.0-beta.32`) with exactly two providers, Google then GitHub (`src/lib/auth/providers.ts`), a role-safe Prisma adapter (`src/lib/auth/adapter.ts`), and database sessions (`src/auth.ts`). No passwords, magic links or other providers. **The authentication module is frozen** (owner decision, 2026-12-06, #47): don't add auth features or change auth behaviour without a new owner-approved issue. A known, documented limitation: an active session for another user makes Auth.js show the `OAuthAccountNotLinked` message (see `docs/project3/evidence/google-oauth.md`).
- ESLint 9 (`eslint-config-next`) + Prettier 3; GitHub Actions CI; Gitleaks.
- Planned next: Playwright, Vercel (preview + production).

## Architecture decisions

- **Pure domain logic in `src/lib/`.** Reward math lives in `src/lib/rewards/` as framework-free, deterministic functions with no I/O. UI and future API routes call into these functions and never duplicate the math.
- **Catalog in the database, read through a repository.** `getCatalogCards()` (`src/lib/catalog/repository.ts`) returns the HW4 `CardProduct` shape plus metadata (`CatalogCard`), so the pure calculators take it unchanged. Rates are stored as integer basis points. The seed (`src/lib/catalog/seed-data.ts`, 10 fictional cards, as-of dated) is insert-only, because it runs on every deploy and must not overwrite admin edits. The database also enforces CHECK constraints (no negative fees, rates or spend). `src/lib/rewards/catalog.ts` stays as the fixture for the HW4 unit tests.
- **DB access only via `src/lib/db.ts`** (`getDb()` lazy singleton; `createPrismaClient(url)` for tests and scripts) and Prisma's parameterized queries. Raw SQL only as tagged templates, never string-built (A03). The generated client in `src/generated/` is gitignored.
- **Authorization lives in a server-side Data Access Layer (A01).** Every protected page calls `requireUser()` / `requireAdmin()`, and every server action or route handler calls `authorizeRequest()` (`src/lib/auth/guards.ts`). Roles are read from the DB on every call (`authorize()`), never trusted from the client or the session payload. Per-user rows go through `assertOwner()`, and admins get no access to other users' wallets. `src/proxy.ts` (Next 16's renamed middleware) only does an optimistic cookie-presence redirect and is never the authorization check. Non-admins get a real 403 via `forbidden()` (`experimental.authInterrupts`).
- **Integration tests never reset databases.** Global setup runs `prisma migrate deploy` against a DB whose name ends in `_test`; tests use unique keys and the idempotent seed. Prisma blocks AI-invoked `migrate reset`; leave that to the human.
- **Money in integer cents.** Convert dollar input to cents once at the boundary; compute rewards in cents; format only for display. Never compare floating-point dollar amounts.
- **Result objects, not exceptions, for user input errors.** The optimizer returns `{ ok: false, error: <code> }` for invalid amounts, empty wallets, unknown cards, or unknown categories. The UI maps codes to messages.
- **Deterministic ordering.** Results are sorted by reward descending, then card name ascending. Every card that ties for the top reward is reported, along with an explicit tie flag. The recommendation never depends on input order.
- **Server pages, client islands.** `/wallet` and `/optimizer` are server components behind `requireUser()` that load the user's wallet via `src/lib/wallet/repository.ts`, then pass plain data to client components. Mutations are server actions (`src/app/wallet/actions.ts`) that take the user id only from the session. Guards `await connection()` so session-dependent pages are never prerendered.

## Coding conventions

- TypeScript `strict`; no `any`; prefer `type` aliases and string-literal unions (for example `SpendCategory`) over enums.
- Use named exports. Use the `@/` import alias for `src/`. Use kebab-case card IDs (`cw-dining-plus`).
- Co-locate tests: `foo.ts` ↔ `foo.test.ts` in the same folder.
- Keep components small. Domain types are imported from `src/lib/rewards/types.ts`, not redefined in UI files.
- Conventional Commits: `test(scope):`, `feat(scope):`, `refactor(scope):`, `docs(scope):`, `chore:`.

## Testing strategy (strict TDD)

- **Red → Green → Refactor, one commit per step.** Write failing tests first and run them to confirm they fail for the right reason, then commit (`test(...)`). Next, write the minimum code to pass and commit (`feat(...)`). Finally, clean up with tests still green and commit (`refactor(...)`). Never put tests and their implementation in the same first commit.
- Unit tests target the pure functions in `src/lib/`. Each acceptance criterion gets at least one test, and the edge cases are mandatory: invalid amounts (0, negative, NaN, Infinity, over the cap, non-numeric strings), empty wallet, unknown card ID, ties, duplicate wallet IDs, and cent rounding.
- Assert exact cent values, not approximate floats.
- Server actions and guards are unit-tested with `vi.mock` for `@/auth`, `next/navigation`, `next/server` and `next/cache`. Repository and authorization behaviour against a real DB goes in `*.int.test.ts`.
- UI is verified manually until Playwright E2E lands (#24): `npm run build` plus a dev-server check with real GitHub sign-in.
- Run `npm run lint`, `npm run typecheck` and `npm test` before every commit; the Stop hook enforces `npm test`.

## Do's and don'ts (project-specific)

- **Do** label every reward figure as an *estimate*. Rates are illustrative and simplified (no caps, MCC nuances, activation, or rotating categories).
- **Do** keep wallet data limited to card-*product* IDs.
- **Do** preserve genuine evidence in `docs/hw4/` (session log, `/init` output, test output). Record real commit hashes; never fabricate or backfill logs, screenshots, or results.
- **Don't** add features outside the frozen five-module scope.
- **Don't** add dependencies without a stated need. Pin exact versions (`--save-exact`) and keep `npm audit` clean.
- **Don't** push, deploy, or rewrite Git history without the owner's explicit approval. Local commits are fine. PRs merge with **merge commits only** (squash and rebase are disabled) so TDD commits stay visible; bring a branch up to date by merging `main`, never rebasing.
- **Don't** write the student's personal reflection documents. Those are student-authored.

## Security considerations (OWASP-aligned)

- **A03 Injection / input validation:** treat every user input as untrusted. Parse amounts with a strict decimal pattern (no exponent or hex), bound them (> 0 and ≤ $1,000,000), and validate category and card IDs against allowlists from the catalog.
- **A04 Insecure design:** never collect card numbers (PAN), CVV, bank credentials, or SSNs. That data must not enter forms, logs, or the database.
- **A05 Misconfiguration / secrets:** secrets live only in `.env` (gitignored). Only `.env.example` with placeholders is tracked. Never read or print `.env*` contents.
- **A06 Vulnerable components:** use exact-pinned dependencies, and run `npm audit` after any dependency change.
- **A01 Broken access control:** enforce per-user wallet ownership and admin-only catalog edits on the server with the guards above, never only in the UI. Every protected resource needs denial tests (anonymous, USER-on-admin, cross-user).
- **A07 Identification & authentication failures:** use Auth.js defaults (secure, httpOnly cookies; CSRF on sign-in) and keep `AUTH_SECRET` in the environment only. Sign-in callback URLs go through `safeCallbackUrl()` (no open redirects). Never enable `allowDangerousEmailAccountLinking`: a new provider account whose email already exists is rejected in `decideSignIn()` (`OAuthAccountNotLinked`), and accounts are never merged by email. New users are provisioned only through `createAuthAdapter()`, which never takes a role from OAuth data.
- **XSS:** render through React's escaping only; no `dangerouslySetInnerHTML`.

## Claude Code workflow & context management

- Permissions: `.claude/settings.json` (shared, committed) allowlists test, build, and read-only Git commands. It denies reading `.env*`, `git push`, `rm -rf`, and network fetch tools. Personal overrides belong in `.claude/settings.local.json` (not committed).
- Skills: `/add-feature <issue#>` (`.claude/skills/add-feature/SKILL.md`) runs the full issue → TDD commits → PR-ready summary workflow. It is user-invoked only.
- Hooks (`.claude/settings.json` → `.claude/hooks/*.mjs`): PreToolUse blocks `.env*` access, lockfile hand-edits, HW4 evidence edits, and git options that write files, run programs or read outside the repo (`--output`, `--ext-diff`, `--textconv`, global `-c`, `--no-index`, plus `$'…'`/`$"…"`/`{a,b}` it can't check; `protect-git-options.mjs`, fails closed, needed because `settings.json` allows `git show`/`git log`/`git diff` without a prompt); PostToolUse runs Prettier + `eslint --fix` on edited files; Stop blocks finishing while `npm test` fails. Evidence: `docs/project3/evidence/hooks.md`.
- Agents: `security-reviewer` (`.claude/agents/security-reviewer.md`, read-only) reviews a PR diff against DoD §3. Post its report on the PR and triage every finding (fixed or justified) in the feature's evidence doc.
- MCP: the GitHub MCP server is shared through `.mcp.json`. The token comes from the `GITHUB_PAT` environment variable, never a file. Setup: `docs/project3/evidence/mcp.md`. Read issues with `mcp__github__issue_read`; ask before any GitHub write action.
- Workflow for each feature: **Explore** (Glob, Grep, Read) → **Plan** (Plan Mode, acceptance criteria) → **Implement** (TDD) → **Commit**.
- Context management strategy: see `docs/hw4/CONTEXT_MANAGEMENT.md`. In short, run `/compact` at phase boundaries, run `/clear` between unrelated tasks, and run `claude --continue` to resume the last session.
