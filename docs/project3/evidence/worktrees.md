# Parallel development with git worktrees (project-level evidence)

> Rubric: "Evidence of worktree usage for parallel feature development; at least 2 features developed in parallel (visible in git branch history)."
> Issue #7 belongs to Togzhan. Whether this evidence closes #7 is for her and Haomiao to agree. It is recorded here as project-level evidence.

On 2026-12-06 Haomiao's lead Claude Code session ran two **feature** issues at the same time, in separate worktrees under `../cardwise_2-wt/`:
- **#3 Auth** in `feat-3` (branch `feat/3-auth`), developed by the lead session
- **#4 persistent wallet** in `feat-4` (branch `feat/4-wallet-persistence`), developed by a sub-agent

Infrastructure (#2 database, then #15 CI, #12 hooks, #16 Gitleaks, #13 agent) ran in further worktrees.

The two feature tracks were decoupled by an explicit contract. Every #4 repository function takes the authenticated `userId` as an argument, and #3's `requireUser()` supplies it. They were integrated afterwards by merge commit `709246b`.

## Snapshot (real output, home path shortened)
```
=== 2026-12-06 09:22:32 PST
$ git worktree list
…/cardwise_2             b44c2a4 [feat/8-add-feature-skill]
…/cardwise_2-wt/demo-15  44e5a92 [demo/15-ci-failure]
…/cardwise_2-wt/demo-16  ff89741 [demo/16-gitleaks-block]
…/cardwise_2-wt/feat-12  f68059a [feat/12-hooks]
…/cardwise_2-wt/feat-13  98ca305 [feat/13-security-reviewer]
…/cardwise_2-wt/feat-15  f68059a [feat/15-ci-pipeline]
…/cardwise_2-wt/feat-16  ffbb1a4 [feat/16-gitleaks]
…/cardwise_2-wt/feat-2   8be7722 [feat/2-prisma-postgres]
…/cardwise_2-wt/feat-3   de27742 [feat/3-auth]
…/cardwise_2-wt/feat-4   d90bde6 [feat/4-wallet-persistence]

$ git log --all --since="2026-12-06 08:00" --date=format:"%H:%M:%S" --format="%ad %h %d %s" -- (feature branches, newest first)
09:22:30 d90bde6 docs(wallet): record wallet persistence TDD evidence, auth contract, and wiring left for the lead (#4)
09:22:26 de27742 docs(auth): fix hardcoded-secret scan evidence (previous run aborted on an unquoted zsh glob) (#3)
09:22:03 1973cf1 docs(auth): record auth design, HTTP redirect evidence, and env vars; evolve CLAUDE.md for RBAC (#3, #18)
09:21:47 2e53a36 feat(wallet): add wallet manager and wallet-aware optimizer components (#4)
09:21:00 0e96aba refactor(auth): share one sign-in path builder across proxy and guards (#3)
09:20:39 feb4fb2 feat(auth): validate sign-in callback URLs against open redirects (GREEN) (#3)
09:20:38 f595ecf refactor(wallet): document auth contract, share INVALID_USER result, tidy wallet types (#4)
09:20:15 2e825e1 test(auth): add failing open-redirect tests for sign-in callback URLs (RED) (#3)
09:19:59 a875f25 feat(wallet): persist user-scoped wallet and optimize over it (GREEN) (#4)
09:19:58 db8e2c8 feat(auth): add Auth.js GitHub sign-in, DB-backed role/ownership guards, and proxy redirect (GREEN) (#3)
09:18:41 b5b9d23 test(wallet): add failing integration tests for persistent user-scoped wallet (RED) (#4)
09:18:40 e3f4c4e test(auth): add failing tests for role/ownership authorization and proxy redirects (RED) (#3)
09:17:20 f68059a docs(ci): add CI pipeline evidence with local stage outputs (#15)
09:16:23 4770b74 Merge branch 'feat/2-prisma-postgres' into feat/4-wallet-persistence (#4 builds on #2 schema)
09:16:00 8be7722 docs(db): document data model, DB commands, and evidence; evolve CLAUDE.md for Prisma (#2, #18)
09:15:31 3ae6c45 chore(lint): treat ESLint warnings as failures (#15)
09:14:39 29f151b refactor(db): extract basis-point rate conversion shared by seed and repository (#2)
09:14:39 e3c6190 chore(ci): add GitHub Actions pipeline with lint, typecheck, test, audit (#15)
09:13:43 a942eed feat(db): add Prisma schema, init migration, idempotent catalog seed, and repository (GREEN) (#2)
09:13:25 ab8f323 chore(test): add v8 coverage reporting (#15)
09:12:53 edae057 style: apply prettier formatting (#15)
09:12:42 a3c3d0f chore(lint): add ESLint 9 flat config and Prettier (#15)
09:10:57 33026be test(db): add failing integration tests for schema, idempotent seed, and catalog repository (RED) (#2)
09:05:00 98ca305 Merge pull request #34 from stone-coding/feat/8-add-feature-skill
```

The #3 and #4 RED, GREEN and REFACTOR commits interleave within seconds (09:18:40 / 09:18:41, 09:19:58 / 09:19:59, 09:20:38 / 09:21:00), and both branches are visible in `git log --graph --all`.

# Issue #7: Card Comparison ∥ CPP Calculator UI (Togzhan, 2026-12-12 → 2026-12-13)

Issue #7 asks for Card Comparison and the CPP Calculator to be developed in parallel. Togzhan ran them as two **feature** issues at once, each in its own worktree next to the main checkout and each with its own Claude Code session:
- **#5 Card Comparison** in `C:/dev/cardwise-5` (branch `feat/5-card-comparison`, PR #55)
- **#6 CPP Calculator page** in `C:/dev/cardwise-6ui` (branch `feat/6-cpp-ui`, PR #54). The `calculateCpp` pure logic for #6 had already merged in PR #32. This branch adds `parseCppInput` and the `/cpp` page.

Both branches were created from `main` at `fb1c04d` (merge of PR #53) on 2026-12-12, 7 seconds apart. `git merge-base main <branch>` returns `fb1c04d` for both, and the branch reflogs record the creation:
```
$ git reflog show --date=iso feat/5-card-comparison | tail -1
fb1c04d feat/5-card-comparison@{2026-12-12 14:19:51 -0800}: branch: Created from HEAD
$ git reflog show --date=iso feat/6-cpp-ui | tail -1
fb1c04d feat/6-cpp-ui@{2026-12-12 14:19:58 -0800}: branch: Created from HEAD
```

The two tracks share no source files. #5 touches `src/lib/comparison/` and `src/app/compare/`, and #6 touches `src/lib/cpp/` and `src/app/cpp/`. Each reads the catalog or the session only through existing modules (`getCatalogCards()`, `requireUser()`), so the two branches can merge into `main` in either order.

## Snapshot (real output, 2026-12-13)
```
$ git worktree list
C:/dev/cardwise-cs6983-p3  fb1c04d [main]
C:/dev/cardwise-5          644c7fb [feat/5-card-comparison]
C:/dev/cardwise-6          b6f99eb [feat/10-playwright-mcp]
C:/dev/cardwise-6ui        8fb5216 [feat/6-cpp-ui]
```

Screenshot taken from the main checkout when the worktrees were created. Both `git worktree add` commands report `HEAD is now at fb1c04d`, and `git worktree list` shows both new branches at `fb1c04d`:

![git worktree add and git worktree list at creation: cardwise-5 and cardwise-6ui both at fb1c04d](git-worktree-list.png)

## Commit timeline of both branches
```
$ git log feat/5-card-comparison feat/6-cpp-ui --not fb1c04d --author-date-order --date=format:"%Y-%m-%d %H:%M:%S" --format="%ad %h %s"
2026-12-13 07:53:56 644c7fb docs(evidence): index Card Comparison TDD evidence (#5)
2026-12-13 07:52:07 db39ef8 docs(comparison): record security review, triage and page evidence (#5)
2026-12-13 07:51:16 d427e5b test(comparison): deny anonymous access to /compare and validate on the server
2026-12-13 07:47:33 036ddb8 feat(comparison): add /compare page
2026-12-13 07:39:52 9a31496 docs(comparison): record TDD commit hashes for cycles 2–4 (#5)
2026-12-13 07:39:34 6efe789 feat(comparison): parse card ids from search params (GREEN)
2026-12-13 07:36:57 f7d06f9 test(comparison): parse card ids from the query string (RED)
2026-12-13 07:35:30 fbe60c0 refactor(comparison): extract bestBy and derive best ids from row cells
2026-12-13 07:34:01 694bb66 feat(comparison): mark best value per row (GREEN)
2026-12-13 07:32:13 2b6c5a1 test(comparison): best value per row with ties (RED)
2026-12-13 07:30:25 c9da95f feat(comparison): build comparison rows (GREEN)
2026-12-13 07:28:50 0166ad1 test(comparison): build attribute rows with Not listed and base rates (RED)
2026-12-13 07:08:52 8fb5216 docs(cpp): save security-reviewer report for #6 and triage it
2026-12-13 07:08:41 a1b7ddd test(cpp): /cpp redirects anonymous users before parsing the query
2026-12-13 07:05:33 b1a8c21 docs(cpp): record /cpp page commit; manual check moves to Vercel preview (#6)
2026-12-13 07:02:42 ee14ee4 feat(cpp): add /cpp Travel Points Calculator page (#6)
2026-12-13 06:56:48 7223034 docs(cpp): record parseCppInput REFACTOR hash (#6)
2026-12-13 06:56:40 bfedb10 refactor(cpp): parse the baseline with a neutral parseDecimal2
2026-12-13 06:49:25 680f208 docs(cpp): record parseCppInput RED and GREEN hashes (#6)
2026-12-13 06:49:17 ef5dd2c feat(cpp): parse CPP query strings into CppInput (GREEN)
2026-12-12 14:39:09 f2aafff test(cpp): parse CPP query strings into CppInput (RED)
2026-12-12 14:36:44 d75ee9a docs(cpp): plan parseCppInput TDD cycle and /cpp page (#6)
2026-12-12 14:36:35 95096a0 feat(comparison): validate card selection (GREEN)
2026-12-12 14:34:30 3b8d32d test(comparison): validate 2–3 distinct catalog card ids (RED)
2026-12-12 14:33:15 c23359c docs(comparison): plan TDD cycles and page for Card Comparison (#5)
```

On 2026-12-12 the two branches interleave: #5's plan at 14:33:15, #5's RED and GREEN at 14:34:30 and 14:36:35, #6's plan at 14:36:44 (9 seconds after #5's GREEN), then #6's RED at 14:39:09. On 2026-12-13 both worktrees were still open, but the commits come in blocks: #6 finished from 06:49 to 07:08, then #5 ran cycles 2–4 and the page from 07:28 to 07:53. `git log --graph` shows the two branches forking from `fb1c04d`:
```
$ git log --graph --oneline feat/5-card-comparison feat/6-cpp-ui --not fb1c04d^   (middle commits trimmed)
* 644c7fb docs(evidence): index Card Comparison TDD evidence (#5)
…
* c23359c docs(comparison): plan TDD cycles and page for Card Comparison (#5)
| * 8fb5216 docs(cpp): save security-reviewer report for #6 and triage it
…
| * d75ee9a docs(cpp): plan parseCppInput TDD cycle and /cpp page (#6)
|/
* fb1c04d Merge pull request #53 from stone-coding/fix/12-stop-hook-windows
```

## CI and security review on each branch
| | #5 Card Comparison (PR #55) | #6 CPP Calculator page (PR #54) |
|---|---|---|
| CI run | [49130689820](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/49130689820) on `644c7fb`, 2026-12-13 15:55 UTC: lint, typecheck, test, integration, audit and gitleaks all pass | [49126114739](https://github.com/stone-coding/cardwise-cs6983-p3/actions/runs/49126114739) on `8fb5216`, 2026-12-13 15:11 UTC: lint, typecheck, test, integration, audit and gitleaks all pass |
| Vercel preview | Deployment completed (check `Vercel` passes) | Deployment completed (check `Vercel` passes) |
| security-reviewer | Run from the #5 session on the diff at `036ddb8`. Report: [`agents-runs/security-review-issue-5.md`](agents-runs/security-review-issue-5.md). 1 Medium, 1 Info; no Critical, High or secret findings | Run from the #6 session on the diff at `ee14ee4`. Report: `agents-runs/security-review-issue-6.md` on `feat/6-cpp-ui`. 1 Medium, 2 Info; no Critical, High or secret findings |
| Triage | Medium (no anonymous-denial test for `/compare`) **fixed** in `d427e5b`, with a guard-removal mutation check. Info (proxy prefix) accepted and deferred because auth is frozen (#47). See [`card-comparison.md`](card-comparison.md#security-review-dod-3) | Medium (no anonymous-denial test for `/cpp`) **fixed** in `a1b7ddd`, with a guard-removal mutation check. Both Info findings (proxy matcher, `cardNumber` fixture key) accepted. See `cpp-calculator.md` on `feat/6-cpp-ui` |

The #6 report and triage live on `feat/6-cpp-ui` and reach `main` when PR #54 merges. As of this entry, neither security report has been posted as a PR comment yet.
