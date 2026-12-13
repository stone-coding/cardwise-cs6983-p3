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
